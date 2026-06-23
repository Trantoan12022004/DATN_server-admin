const https = require("https");
const path = require("path");
const { GoogleAuth } = require("google-auth-library");
const { prisma } = require("../db/prisma");

const FCM_PROJECT_ID = process.env.FCM_PROJECT_ID || "";
const FCM_SERVICE_ACCOUNT_PATH = process.env.FCM_SERVICE_ACCOUNT_PATH || "";
const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";

let authClient = null;

function normalizeServiceAccountPath() {
    if (!FCM_SERVICE_ACCOUNT_PATH) return "";
    return path.isAbsolute(FCM_SERVICE_ACCOUNT_PATH)
        ? FCM_SERVICE_ACCOUNT_PATH
        : path.resolve(process.cwd(), FCM_SERVICE_ACCOUNT_PATH);
}

async function getAccessToken() {
    const keyFile = normalizeServiceAccountPath();
    if (!keyFile) return "";

    if (!authClient) {
        const auth = new GoogleAuth({ keyFile, scopes: [FCM_SCOPE] });
        authClient = await auth.getClient();
    }

    const tokenResponse = await authClient.getAccessToken();
    return typeof tokenResponse === "string" ? tokenResponse : tokenResponse?.token || "";
}

function stringifyData(value) {
    if (value === null || value === undefined) return undefined;
    if (typeof value === "string") return value;
    return JSON.stringify(value);
}

function normalizeDataObject(data) {
    if (!data || typeof data !== "object") return {};
    return Object.entries(data).reduce((acc, [key, value]) => {
        const stringValue = stringifyData(value);
        if (stringValue !== undefined) acc[key] = stringValue;
        return acc;
    }, {});
}

function postToFcmV1({ projectId, accessToken, payload }) {
    return new Promise((resolve, reject) => {
        const endpoint = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
        const body = JSON.stringify(payload);
        const req = https.request(
            endpoint,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                    "Content-Length": Buffer.byteLength(body),
                },
            },
            (res) => {
                let data = "";
                res.on("data", (chunk) => {
                    data += chunk;
                });
                res.on("end", () => {
                    resolve({ status: res.statusCode || 0, body: data });
                });
            },
        );

        req.on("error", (err) => reject(err));
        req.write(body);
        req.end();
    });
}

async function sendPushToUser(userId, notification) {
    if (!FCM_PROJECT_ID) return;

    const accessToken = await getAccessToken();
    if (!accessToken) return;

    const devices = await prisma.notificationDevice.findMany({
        where: { userId },
        select: { token: true },
    });

    if (devices.length === 0) return;

    const tokens = devices.map((d) => d.token).filter(Boolean);
    const baseData = {
        notificationId: String(notification.id),
        type: notification.type,
        userId: String(userId),
    };
    const extraData = normalizeDataObject(notification.data);

    for (const token of tokens) {
        const payload = {
            message: {
                token,
                notification: {
                    title: notification.title,
                    body: notification.body,
                },
                android: {
                    priority: "HIGH",
                    notification: {
                        channel_id: "appointment_channel",
                    },
                },
                data: {
                    ...baseData,
                    title: notification.title,
                    body: notification.body,
                    ...extraData,
                },
            },
        };

        try {
            const result = await postToFcmV1({
                projectId: FCM_PROJECT_ID,
                accessToken,
                payload,
            });

            if (result.status >= 400) {
                console.error("FCM error response:", result.status, result.body);
            }
        } catch (err) {
            console.error("FCM error:", err?.message || err);
        }
    }
}

async function createNotification({ userId, title, body, type, data }) {
    const notification = await prisma.notification.create({
        data: {
            userId,
            title,
            body,
            type,
            data: data || undefined,
        },
    });

    await sendPushToUser(userId, notification);
    return notification;
}

module.exports = { createNotification };
