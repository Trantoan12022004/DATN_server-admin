const express = require("express");
const { prisma } = require("../db/prisma");

const supportRequestsRouter = express.Router();

const VALID_TYPES = ["PRODUCT_SERVICE", "DISEASE", "PROCEDURE", "RESULT"];
const VALID_STATUSES = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELED"];

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function parseDate(value) {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeType(value) {
    if (!value) return undefined;
    const normalized = String(value).trim().toUpperCase();
    return VALID_TYPES.includes(normalized) ? normalized : null;
}

function normalizeStatus(value) {
    if (!value) return undefined;
    const normalized = String(value).trim().toUpperCase();
    return VALID_STATUSES.includes(normalized) ? normalized : null;
}

function normalizeAttachments(value) {
    if (!value) return [];
    if (Array.isArray(value)) {
        return value
            .flatMap((item) => String(item).split(","))
            .map((item) => item.trim())
            .filter(Boolean);
    }
    return String(value)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
}

function resolveOptionalInt(value) {
    if (value === undefined || value === null || value === "") return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

// POST /api/support-requests
supportRequestsRouter.post("/", async (req, res, next) => {
    try {
        const {
            userId,
            medicalRecordId,
            type,
            description,
            specialty,
            attachments,
            scheduledDate,
            timeSlot,
            note,
        } = req.body || {};

        const resolvedUserId = Number(userId);
        if (!Number.isFinite(resolvedUserId)) {
            return res.status(400).json({ status: "error", message: "userId is required" });
        }

        const normalizedType = normalizeType(type);
        if (!normalizedType) {
            return res.status(400).json({
                status: "error",
                message: "type is required",
                valid: VALID_TYPES,
            });
        }

        if (!isNonEmptyString(description)) {
            return res.status(400).json({
                status: "error",
                message: "description is required",
            });
        }

        const parsedScheduledDate = parseDate(scheduledDate);
        if (scheduledDate && parsedScheduledDate === null) {
            return res.status(400).json({ status: "error", message: "scheduledDate is invalid" });
        }

        const resolvedMedicalRecordId = resolveOptionalInt(medicalRecordId);

        const supportRequest = await prisma.supportRequest.create({
            data: {
                userId: resolvedUserId,
                medicalRecordId: resolvedMedicalRecordId,
                type: normalizedType,
                description: description.trim(),
                specialty: isNonEmptyString(specialty) ? specialty.trim() : undefined,
                attachments: normalizeAttachments(attachments),
                scheduledDate: parsedScheduledDate || undefined,
                timeSlot: isNonEmptyString(timeSlot) ? timeSlot.trim() : undefined,
                note: isNonEmptyString(note) ? note.trim() : undefined,
            },
            include: { user: true, medicalRecord: true },
        });

        res.json({ status: "ok", data: supportRequest });
    } catch (e) {
        next(e);
    }
});

// GET /api/support-requests?userId=1&type=DISEASE&status=PENDING&from=...&to=...
supportRequestsRouter.get("/", async (req, res, next) => {
    try {
        const userId = req.query.userId ? Number(req.query.userId) : undefined;
        const type = normalizeType(req.query.type);
        const status = normalizeStatus(req.query.status);
        const from = req.query.from ? parseDate(req.query.from) : undefined;
        const to = req.query.to ? parseDate(req.query.to) : undefined;

        if (req.query.type && type === null) {
            return res
                .status(400)
                .json({ status: "error", message: "type is invalid", valid: VALID_TYPES });
        }
        if (req.query.status && status === null) {
            return res
                .status(400)
                .json({ status: "error", message: "status is invalid", valid: VALID_STATUSES });
        }
        if (req.query.from && from === null) {
            return res.status(400).json({ status: "error", message: "from is invalid" });
        }
        if (req.query.to && to === null) {
            return res.status(400).json({ status: "error", message: "to is invalid" });
        }

        const where = {};
        if (Number.isFinite(userId)) where.userId = userId;
        if (type) where.type = type;
        if (status) where.status = status;
        if (from || to) {
            where.createdAt = {};
            if (from) where.createdAt.gte = from;
            if (to) where.createdAt.lte = to;
        }

        const supportRequests = await prisma.supportRequest.findMany({
            where,
            orderBy: { createdAt: "desc" },
            include: { user: true, medicalRecord: true },
        });

        res.json({ status: "ok", data: supportRequests });
    } catch (e) {
        next(e);
    }
});

// GET /api/support-requests/:id
supportRequestsRouter.get("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const supportRequest = await prisma.supportRequest.findUnique({
            where: { id },
            include: { user: true, medicalRecord: true },
        });

        if (!supportRequest) {
            return res.status(404).json({ status: "error", message: "support request not found" });
        }

        res.json({ status: "ok", data: supportRequest });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/support-requests/:id
supportRequestsRouter.patch("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const {
            medicalRecordId,
            type,
            status,
            description,
            specialty,
            attachments,
            scheduledDate,
            timeSlot,
            note,
        } = req.body || {};

        const normalizedType = normalizeType(type);
        if (type && normalizedType === null) {
            return res
                .status(400)
                .json({ status: "error", message: "type is invalid", valid: VALID_TYPES });
        }

        const normalizedStatus = normalizeStatus(status);
        if (status && normalizedStatus === null) {
            return res
                .status(400)
                .json({ status: "error", message: "status is invalid", valid: VALID_STATUSES });
        }

        const parsedScheduledDate = parseDate(scheduledDate);
        if (scheduledDate && parsedScheduledDate === null) {
            return res.status(400).json({ status: "error", message: "scheduledDate is invalid" });
        }

        const resolvedMedicalRecordId = resolveOptionalInt(medicalRecordId);

        const supportRequest = await prisma.supportRequest.update({
            where: { id },
            data: {
                medicalRecordId: resolvedMedicalRecordId,
                type: normalizedType || undefined,
                status: normalizedStatus || undefined,
                description: isNonEmptyString(description) ? description.trim() : undefined,
                specialty: isNonEmptyString(specialty) ? specialty.trim() : undefined,
                attachments:
                    attachments !== undefined ? normalizeAttachments(attachments) : undefined,
                scheduledDate: parsedScheduledDate || undefined,
                timeSlot: isNonEmptyString(timeSlot) ? timeSlot.trim() : undefined,
                note: isNonEmptyString(note) ? note.trim() : undefined,
            },
            include: { user: true, medicalRecord: true },
        });

        res.json({ status: "ok", data: supportRequest });
    } catch (e) {
        next(e);
    }
});

// DELETE /api/support-requests/:id
supportRequestsRouter.delete("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        await prisma.supportRequest.delete({ where: { id } });

        res.json({ status: "ok", data: { deleted: true } });
    } catch (e) {
        next(e);
    }
});

module.exports = { supportRequestsRouter, VALID_TYPES, VALID_STATUSES };
