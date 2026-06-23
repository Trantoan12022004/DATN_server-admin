const express = require("express");
const { prisma } = require("../db/prisma");
const { createNotification } = require("../utils/notificationService");

const notificationsRouter = express.Router();

const VALID_PLATFORMS = ["ANDROID", "IOS", "WEB", "UNKNOWN"];
const VALID_TYPES = [
    "APPOINTMENT_STATUS",
    "APPOINTMENT_PROGRESS",
    "APPOINTMENT_SYNC",
    "APPOINTMENT_REMINDER_24H",
    "APPOINTMENT_REMINDER_2H",
];

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

// GET /api/notifications?userId=1&unreadOnly=true&limit=20
notificationsRouter.get("/", async (req, res, next) => {
    try {
        const userId = req.query.userId ? Number(req.query.userId) : undefined;
        if (!Number.isFinite(userId)) {
            return res.status(400).json({ status: "error", message: "userId is required" });
        }

        const unreadOnly = String(req.query.unreadOnly || "false").toLowerCase() === "true";
        const limit = req.query.limit ? Number(req.query.limit) : 20;

        const where = { userId };
        if (unreadOnly) where.isRead = false;

        const notifications = await prisma.notification.findMany({
            where,
            orderBy: { createdAt: "desc" },
            take: Number.isFinite(limit) ? Math.min(limit, 100) : 20,
        });

        res.json({ status: "ok", data: notifications });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/notifications/:id/read
notificationsRouter.patch("/:id/read", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const notification = await prisma.notification.update({
            where: { id },
            data: { isRead: true },
        });

        res.json({ status: "ok", data: notification });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/notifications/read-all?userId=1
notificationsRouter.patch("/read-all", async (req, res, next) => {
    try {
        const userId = req.query.userId ? Number(req.query.userId) : undefined;
        if (!Number.isFinite(userId)) {
            return res.status(400).json({ status: "error", message: "userId is required" });
        }

        const result = await prisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true },
        });

        res.json({ status: "ok", data: { updated: result.count } });
    } catch (e) {
        next(e);
    }
});

// POST /api/notifications/device-token
// Body: { userId, token, platform }
notificationsRouter.post("/device-token", async (req, res, next) => {
    try {
        const { userId, token, platform } = req.body || {};
        const resolvedUserId = Number(userId);
        const normalizedPlatform = String(platform || "UNKNOWN")
            .trim()
            .toUpperCase();

        if (!Number.isFinite(resolvedUserId) || !isNonEmptyString(token)) {
            return res.status(400).json({
                status: "error",
                message: "userId and token are required",
            });
        }

        if (!VALID_PLATFORMS.includes(normalizedPlatform)) {
            return res.status(400).json({
                status: "error",
                message: "platform is invalid",
                valid: VALID_PLATFORMS,
            });
        }

        const device = await prisma.notificationDevice.upsert({
            where: { token: token.trim() },
            create: {
                userId: resolvedUserId,
                token: token.trim(),
                platform: normalizedPlatform,
                lastUsedAt: new Date(),
            },
            update: {
                userId: resolvedUserId,
                platform: normalizedPlatform,
                lastUsedAt: new Date(),
            },
        });

        res.json({ status: "ok", data: device });
    } catch (e) {
        next(e);
    }
});

// POST /api/notifications/test
// Body: { userId, title, body, type, data }
notificationsRouter.post("/test", async (req, res, next) => {
    try {
        const { userId, title, body, type, data } = req.body || {};
        const resolvedUserId = Number(userId);
        const resolvedType = isNonEmptyString(type) ? String(type).trim() : "APPOINTMENT_STATUS";

        if (!Number.isFinite(resolvedUserId)) {
            return res.status(400).json({ status: "error", message: "userId is required" });
        }

        if (!isNonEmptyString(title) || !isNonEmptyString(body)) {
            return res.status(400).json({
                status: "error",
                message: "title and body are required",
            });
        }

        if (!VALID_TYPES.includes(resolvedType)) {
            return res.status(400).json({
                status: "error",
                message: "type is invalid",
                valid: VALID_TYPES,
            });
        }

        const notification = await createNotification({
            userId: resolvedUserId,
            title: title.trim(),
            body: body.trim(),
            type: resolvedType,
            data: data && typeof data === "object" ? data : undefined,
        });

        res.json({ status: "ok", data: notification });
    } catch (e) {
        next(e);
    }
});

module.exports = { notificationsRouter };
