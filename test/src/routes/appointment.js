const express = require("express");
const { prisma } = require("../db/prisma");
const { createNotification } = require("../utils/notificationService");

const appointmentRouter = express.Router();

const VALID_STATUSES = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELED"];
const VALID_QUEUE_STATUSES = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELED"];

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function parseDate(value) {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeStatus(value) {
    if (!value) return undefined;
    const normalized = String(value).trim().toUpperCase();
    return VALID_STATUSES.includes(normalized) ? normalized : null;
}

function formatDateTime(date, timeSlot) {
    const dateText = date instanceof Date ? date.toLocaleDateString("vi-VN") : "";
    const timeText = isNonEmptyString(timeSlot) ? ` (${timeSlot.trim()})` : "";
    return `${dateText}${timeText}`.trim();
}
function formatStatus(status) {
    const statusMap = {
        PENDING: "Chờ xác nhận",
        CONFIRMED: "Đã xác nhận",
        IN_PROGRESS: "Đang trong quy trình khám",
        COMPLETED: "Hoàn thành",
        CANCELED: "Đã hủy",
    };

    return statusMap[status] || status || "Không xác định";
}

function formatQueueStatus(status) {
    const statusMap = {
        PENDING: "Chờ vào phòng khám",
        CONFIRMED: "Vào khám",
        IN_PROGRESS: "Đang khám",
        COMPLETED: "Hoàn thành khám",
        CANCELED: "Đã hủy",
    };
    return statusMap[status] || status || "-";
}

function getAppointmentNotifyUserId(appointment) {
    return appointment.userIdBook || appointment.userId || null;
}

async function notifyAppointmentBooker(appointment, { title, body, type, data = {} }) {
    const userId = getAppointmentNotifyUserId(appointment);
    if (!userId) return;

    await createNotification({
        userId,
        title,
        body,
        type,
        data: {
            appointmentId: appointment.id,
            status: appointment.status,
            ...data,
        },
    });
}

const RELATION_LABELS = {
    GRANDFATHER_PATERNAL: "Ông nội",
    GRANDFATHER_MATERNAL: "Ông ngoại",
    GRANDMOTHER_PATERNAL: "Bà nội",
    GRANDMOTHER_MATERNAL: "Bà ngoại",
    FATHER: "Cha",
    MOTHER: "Mẹ",
    SPOUSE_HUSBAND: "Chồng",
    SPOUSE_WIFE: "Vợ",
    CHILD: "Con",
    OLDER_BROTHER: "Anh",
    OLDER_SISTER: "Chị",
    YOUNGER_SIBLING: "Em",
    GRANDCHILD: "Cháu",
};


function getDayRange(date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);
    return { startOfDay, endOfDay };
}

function sortQueueAppointments(appointments) {
    return [...appointments].sort((a, b) => {
        const orderA = a.appointmentOrder ?? a.queuePosition ?? Number.MAX_SAFE_INTEGER;
        const orderB = b.appointmentOrder ?? b.queuePosition ?? Number.MAX_SAFE_INTEGER;
        if (orderA !== orderB) return orderA - orderB;
        return a.id - b.id;
    });
}

function needsQueueRenumber(appointments) {
    if (appointments.length === 0) return false;
    if (appointments.some((a) => a.queuePosition == null || a.appointmentOrder == null)) {
        return true;
    }
    const orders = appointments.map((a) => a.appointmentOrder ?? a.queuePosition);
    return new Set(orders).size !== orders.length;
}

function buildActiveQueueWhere(scheduledDate) {
    const { startOfDay, endOfDay } = getDayRange(scheduledDate);
    return {
        scheduledDate: { gte: startOfDay, lte: endOfDay },
        status: "IN_PROGRESS",
        OR: [
            { queueStatus: null },
            { queueStatus: { in: ["PENDING", "CONFIRMED", "IN_PROGRESS"] } },
        ],
    };
}

async function getNextQueueOrder(client, scheduledDate) {
    const where = buildActiveQueueWhere(scheduledDate);
    const result = await client.appointment.aggregate({
        where,
        _max: {
            appointmentOrder: true,
            queuePosition: true,
        },
    });
    const maxOrder = Math.max(result._max.appointmentOrder ?? 0, result._max.queuePosition ?? 0);
    return maxOrder + 1;
}

async function renumberQueueAppointments(client, appointments) {
    const sorted = sortQueueAppointments(appointments);
    await client.$transaction(
        sorted.map((appointment, index) =>
            client.appointment.update({
                where: { id: appointment.id },
                data: {
                    queuePosition: index + 1,
                    appointmentOrder: index + 1,
                },
            }),
        ),
    );
    const positionById = new Map(sorted.map((appointment, index) => [appointment.id, index + 1]));
    return sorted.map((appointment) => ({
        ...appointment,
        queuePosition: positionById.get(appointment.id),
        appointmentOrder: positionById.get(appointment.id),
    }));
}

async function ensureDayQueueNormalized(client, scheduledDate) {
    const appointments = await client.appointment.findMany({
        where: buildActiveQueueWhere(scheduledDate),
        select: {
            id: true,
            appointmentOrder: true,
            queuePosition: true,
            queueStatus: true,
        },
        orderBy: [{ appointmentOrder: "asc" }, { queuePosition: "asc" }, { id: "asc" }],
    });
    const inQueue = appointments.filter(
        (a) => a.queueStatus !== "COMPLETED" && a.queueStatus !== "CANCELED",
    );
    if (needsQueueRenumber(inQueue)) {
        await renumberQueueAppointments(client, inQueue);
    }
}

async function findCurrentExaminingOrder({ scheduledDate, serviceId, doctorId }) {
    const { startOfDay, endOfDay } = getDayRange(scheduledDate);

    const where = {
        scheduledDate: { gte: startOfDay, lte: endOfDay },
        status: "IN_PROGRESS",
        queueStatus: "IN_PROGRESS", // đang khám thật sự
    };

    // Nên lọc theo bác sĩ (và/hoặc dịch vụ) để đúng hàng chờ
    if (doctorId) where.doctorId = doctorId;
    if (serviceId) where.serviceId = serviceId;

    const current = await prisma.appointment.findFirst({
        where,
        select: { appointmentOrder: true, queuePosition: true },
        orderBy: [{ appointmentOrder: "asc" }, { queuePosition: "asc" }],
    });

    return current?.appointmentOrder ?? current?.queuePosition ?? null;
}

// POST /api/appointments
// Create appointment
appointmentRouter.post("/", async (req, res, next) => {
    try {
        const {
            userId,
            userIdBook,
            phone,
            serviceId,
            fullName,
            address,
            reason,
            scheduledDate,
            timeSlot,
        } = req.body || {};

        if (!isNonEmptyString(fullName) || !isNonEmptyString(timeSlot) || !scheduledDate) {
            return res.status(400).json({
                status: "error",
                message: "fullName, scheduledDate, timeSlot are required",
            });
        }

        const parsedDate = parseDate(scheduledDate);
        if (!parsedDate) {
            return res.status(400).json({ status: "error", message: "scheduledDate is invalid" });
        }

        let resolvedUserId = Number(userId);
        let resolvedUserIdBook = Number(userIdBook); // người đặt lịch
        if (!Number.isFinite(resolvedUserId) && isNonEmptyString(phone)) {
            const user = await prisma.user.findUnique({
                where: { phone: phone.trim() },
                select: { id: true },
            });
            if (user) resolvedUserId = user.id;
        }

        const resolvedServiceId = Number(serviceId);

        const appointment = await prisma.appointment.create({
            data: {
                userId: Number.isFinite(resolvedUserId) ? resolvedUserId : undefined,
                userIdBook: Number.isFinite(resolvedUserIdBook) ? resolvedUserIdBook : undefined,
                serviceId: Number.isFinite(resolvedServiceId) ? resolvedServiceId : undefined,
                fullName: fullName.trim(),
                phone: isNonEmptyString(phone) ? phone.trim() : "",
                address: isNonEmptyString(address) ? address.trim() : undefined,
                reason: isNonEmptyString(reason) ? reason.trim() : undefined,
                scheduledDate: parsedDate,
                timeSlot: timeSlot.trim(),
            },
            include: {
                user: true,
                service: true,
            },
        });

        if (Number.isFinite(resolvedUserId)) {
            await createNotification({
                userId: resolvedUserIdBook,
                title: "Lịch khám của bạn đã được tạo thành công",
                body: `Thời gian ${formatDateTime(appointment.scheduledDate, appointment.timeSlot)}`,
                type: "APPOINTMENT_STATUS",
                data: { appointmentId: appointment.id, status: appointment.status },
            });
        }

        res.json({ status: "ok", data: appointment });
    } catch (e) {
        next(e);
    }
});

// GET /api/appointments?phone=...&userId=...&status=...&from=...&to=...
// List appointments
appointmentRouter.get("/", async (req, res, next) => {
    try {
        const userId = req.query.userId ? Number(req.query.userId) : undefined;
        const phone = req.query.phone ? String(req.query.phone).trim() : undefined;
        const status = normalizeStatus(req.query.status);
        const from = req.query.from ? parseDate(req.query.from) : undefined;
        const to = req.query.to ? parseDate(req.query.to) : undefined;

        if (req.query.status && status === null) {
            return res.status(400).json({
                status: "error",
                message: "status is invalid",
                valid: VALID_STATUSES,
            });
        }

        if (req.query.from && from === null) {
            return res.status(400).json({ status: "error", message: "from is invalid" });
        }
        if (req.query.to && to === null) {
            return res.status(400).json({ status: "error", message: "to is invalid" });
        }

        const where = {};
        let relationByUserId = new Map();
        if (Number.isFinite(userId)) {
            const relations = await prisma.userRelation.findMany({
                where: {
                    OR: [{ fromUserId: userId }, { toUserId: userId }],
                },
                select: { fromUserId: true, toUserId: true, type: true },
            });

            const relatedUserIds = new Set([userId]);
            for (const relation of relations) {
                if (relation.fromUserId === userId) {
                    relatedUserIds.add(relation.toUserId);
                    if (!relationByUserId.has(relation.toUserId)) {
                        relationByUserId.set(relation.toUserId, relation.type);
                    }
                } else {
                    relatedUserIds.add(relation.fromUserId);
                    if (!relationByUserId.has(relation.fromUserId)) {
                        relationByUserId.set(relation.fromUserId, relation.type);
                    }
                }
            }

            where.userId = { in: Array.from(relatedUserIds) };
        }
        if (!Number.isFinite(userId) && phone) where.phone = phone;
        if (status) where.status = status;
        if (from || to) {
            where.scheduledDate = {};
            if (from) where.scheduledDate.gte = from;
            if (to) where.scheduledDate.lte = to;
        }

        const appointments = await prisma.appointment.findMany({
            where,
            orderBy: { scheduledDate: "asc" },
            include: {
                user: true,
                userBook: true,
                service: true,
                doctor: true,
                medicalRecord: {
                    select: {
                        id: true,
                        medicalRecordName: true,
                        sid: true,
                        visitDate: true,
                        note: true,
                        labResults: true,
                        imagingResults: true,
                    },
                },
            },
        });

        const currentOrderCache = new Map();

        const enrichedAppointments = await Promise.all(
            appointments.map(async (appointment) => {
                const cacheKey = [
                    appointment.scheduledDate.toISOString().slice(0, 10),
                    appointment.doctorId ?? "none",
                    appointment.serviceId ?? "none",
                ].join("_");
                if (!currentOrderCache.has(cacheKey)) {
                    currentOrderCache.set(
                        cacheKey,
                        await findCurrentExaminingOrder({
                            scheduledDate: appointment.scheduledDate,
                            serviceId: appointment.serviceId,
                            doctorId: appointment.doctorId,
                        }),
                    );
                }
                return {
                    ...appointment,
                    currentExaminingOrder: currentOrderCache.get(cacheKey),
                };
            }),
        );
        const responseData = Number.isFinite(userId)
            ? enrichedAppointments.map((appointment) => {
                if (appointment.userId === userId) {
                    return {
                        ...appointment,
                        ownerRelation: "ME",
                        ownerRelationLabel: "Tôi",
                    };
                }

                const relationType = relationByUserId.get(appointment.userId);
                return {
                    ...appointment,
                    ownerRelation: relationType || "UNKNOWN",
                    ownerRelationLabel: relationType
                        ? RELATION_LABELS[relationType] || relationType
                        : appointment.user?.fullName || appointment.fullName,
                };
            })
            : enrichedAppointments;

        res.json({ status: "ok", data: responseData });
    } catch (e) {
        next(e);
    }
});

// GET /api/appointments/:id
// Get appointment detail
appointmentRouter.get("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const appointment = await prisma.appointment.findUnique({
            where: { id },
            include: {
                user: true,
                service: true,
                medicalRecord: {
                    include: { labResults: true, imagingResults: true },
                },
            },
        });

        if (!appointment) {
            return res.status(404).json({ status: "error", message: "appointment not found" });
        }

        const { medicalRecord, ...appointmentData } = appointment;
        const responseData = {
            ...appointmentData,
            medicalRecord: medicalRecord ? [medicalRecord] : [],
        };

        res.json({ status: "ok", data: responseData });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/appointments/:id
// Update appointment status or info
appointmentRouter.patch("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const { status, cancelReason, scheduledDate, timeSlot, address, reason } = req.body || {};
        const normalizedStatus = normalizeStatus(status);

        if (status && normalizedStatus === null) {
            return res.status(400).json({
                status: "error",
                message: "status is invalid",
                valid: VALID_STATUSES,
            });
        }

        const parsedDate = parseDate(scheduledDate);
        if (scheduledDate && parsedDate === null) {
            return res.status(400).json({ status: "error", message: "scheduledDate is invalid" });
        }

        const previous = status
            ? await prisma.appointment.findUnique({
                where: { id },
                select: {
                    status: true,
                    userId: true,
                    userIdBook: true,
                    scheduledDate: true,
                    timeSlot: true,
                },
            })
            : null;

        const appointment = await prisma.appointment.update({
            where: { id },
            data: {
                status: normalizedStatus || undefined,
                cancelReason: isNonEmptyString(cancelReason) ? cancelReason.trim() : undefined,
                scheduledDate: parsedDate || undefined,
                timeSlot: isNonEmptyString(timeSlot) ? timeSlot.trim() : undefined,
                address: isNonEmptyString(address) ? address.trim() : undefined,
                reason: isNonEmptyString(reason) ? reason.trim() : undefined,
            },
            include: { user: true, service: true },
        });

        if (previous && previous.userIdBook && status && previous.status !== appointment.status) {
            const isProgress = appointment.status === "IN_PROGRESS";
            await createNotification({
                userId: previous.userIdBook,
                title: "Lịch khám của bạn đã được cập nhât",
                body: `Trạng thái mới: ${formatStatus(appointment.status)}. Thời gian: ${formatDateTime(
                    appointment.scheduledDate,
                    appointment.timeSlot,
                )}`,
                type: isProgress ? "APPOINTMENT_PROGRESS" : "APPOINTMENT_STATUS",
                data: { appointmentId: appointment.id, status: appointment.status },
            });
        }

        res.json({ status: "ok", data: appointment });
    } catch (e) {
        next(e);
    }
});

// GET /api/appointments/admin/queue?date=...&serviceId=...
// Get waiting list for admin (queue management)
appointmentRouter.get("/admin/queue", async (req, res, next) => {
    try {
        const { requireRole } = require("../middleware/auth");

        // Check auth manually since this is embedded in GET /:id
        if (!req.user || req.user.role !== "ADMIN") {
            return res.status(403).json({
                status: "error",
                message: "Bạn không có quyền truy cập",
            });
        }

        const { date, serviceId } = req.query;

        let queryDate = new Date();
        if (date) {
            const parsedDate = parseDate(date);
            if (parsedDate && parsedDate !== null) {
                queryDate = parsedDate;
            }
        }

        // Get start and end of day
        const startOfDay = new Date(queryDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(queryDate);
        endOfDay.setHours(23, 59, 59, 999);

        // Build where clause
        const where = {
            scheduledDate: {
                gte: startOfDay,
                lte: endOfDay,
            },
            status: { in: ["PENDING", "CONFIRMED", "IN_PROGRESS"] },
        };

        if (serviceId) {
            const sId = Number(serviceId);
            if (!isNaN(sId)) {
                where.serviceId = sId;
            }
        }

        await ensureDayQueueNormalized(prisma, queryDate);

        // Get queue
        const queue = await prisma.appointment.findMany({
            where,
            select: {
                id: true,
                fullName: true,
                phone: true,
                reason: true,
                timeSlot: true,
                status: true,
                queueStatus: true,
                queuePosition: true,
                appointmentOrder: true,
                doctorId: true,
                service: {
                    select: {
                        id: true,
                        serviceName: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        fullName: true,
                        specialization: true,
                    },
                },
                medicalRecord: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        fullName: true,
                    },
                },
            },
            orderBy: [{ appointmentOrder: "asc" }, { queuePosition: "asc" }, { id: "asc" }],
        });

        const withQueueDefaults = queue.map((a) =>
            a.status === "IN_PROGRESS" && !a.queueStatus ? { ...a, queueStatus: "PENDING" } : a,
        );

        res.json({
            status: "ok",
            data: {
                date: queryDate.toISOString().split("T")[0],
                queue: withQueueDefaults,
            },
        });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/appointments/:id/confirm
// Admin xác nhận lịch hẹn: PENDING -> CONFIRMED
appointmentRouter.patch("/:id/confirm", async (req, res, next) => {
    try {
        if (!req.user || req.user.role !== "ADMIN") {
            return res.status(403).json({
                status: "error",
                message: "Chỉ admin có thể xác nhận lịch",
            });
        }

        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({
                status: "error",
                message: "id must be a number",
            });
        }

        const current = await prisma.appointment.findUnique({
            where: { id },
            select: {
                id: true,
                status: true,
                userIdBook: true,
                scheduledDate: true,
                timeSlot: true,
            },
        });

        console.log("current", current);

        if (!current) {
            return res.status(404).json({
                status: "error",
                message: "Lịch khám không tồn tại",
            });
        }

        if (current.status !== "PENDING") {
            return res.status(400).json({
                status: "error",
                message: "Chỉ có thể xác nhận lịch ở trạng thái PENDING",
            });
        }

        const appointment = await prisma.appointment.update({
            where: { id },
            data: {
                status: "CONFIRMED",
            },
            include: {
                doctor: true,
                service: true,
            },
        });



        if (current.userIdBook) {
            await createNotification({
                userId: current.userIdBook,
                title: "Lịch khám của bạn đã được xác nhận",
                body: `Trạng thái mới: ${formatStatus(appointment.status)}. Thời gian: ${formatDateTime(
                    current.scheduledDate,
                    current.timeSlot,
                )}`,
                type: "APPOINTMENT_STATUS",
                data: {
                    appointmentId: appointment.id,
                    status: appointment.status,
                },
            });
        }

        res.json({
            status: "ok",
            data: appointment,
        });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/appointments/:id/receive-into-clinic
// Admin tiếp nhận vào hàng phòng khám: CONFIRMED -> IN_PROGRESS + queueStatus PENDING
appointmentRouter.patch("/:id/receive-into-clinic", async (req, res, next) => {
    try {
        if (!req.user || req.user.role !== "ADMIN") {
            return res.status(403).json({
                status: "error",
                message: "Chỉ admin có thể tiếp nhận vào hàng phòng khám",
            });
        }

        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const current = await prisma.appointment.findUnique({
            where: { id },
            select: { id: true, status: true, doctorId: true, scheduledDate: true },
        });

        if (!current) {
            return res.status(404).json({ status: "error", message: "Lịch khám không tồn tại" });
        }

        if (current.status !== "CONFIRMED") {
            return res.status(400).json({
                status: "error",
                message: "Chỉ có thể tiếp nhận lịch đã xác nhận (CONFIRMED)",
            });
        }

        if (!current.doctorId) {
            return res.status(400).json({
                status: "error",
                message: "Phải gán bác sĩ trước khi tiếp nhận vào hàng phòng khám",
            });
        }

        const appointment = await prisma.$transaction(
            async (tx) => {
                const nextOrder = await getNextQueueOrder(tx, current.scheduledDate);
                return tx.appointment.update({
                    where: { id },
                    data: {
                        status: "IN_PROGRESS",
                        queueStatus: "PENDING",
                        queuePosition: nextOrder,
                        appointmentOrder: nextOrder,
                    },
                    include: { doctor: true, service: true },
                });
            },
            { isolationLevel: "Serializable" },
        );
        if (appointment.userIdBook) {
            await createNotification({
                userId: appointment.userIdBook,
                title: "Đã được tiếp nhận vào hàng phòng khám",
                body: `Trạng thái mới: ${formatStatus(appointment.status)}. Vui lòng kiểm tra số thứ tự. Thời gian: ${formatDateTime(
                    appointment.scheduledDate,
                    appointment.timeSlot,
                )}`,
                type: "APPOINTMENT_STATUS",
                data: {
                    appointmentId: appointment.id,
                    status: appointment.status,
                },
            });
        }

        res.json({ status: "ok", data: appointment });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/appointments/:id/clinic-queue/receive
// Bác sĩ tiếp nhận bệnh nhân: queueStatus PENDING -> CONFIRMED
appointmentRouter.patch("/:id/clinic-queue/receive", async (req, res, next) => {
    try {
        if (!req.user || !["DOCTOR", "ADMIN"].includes(req.user.role)) {
            return res.status(403).json({
                status: "error",
                message: "Chỉ bác sĩ có thể tiếp nhận bệnh nhân",
            });
        }

        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const current = await prisma.appointment.findUnique({
            where: { id },
            select: { id: true, status: true, queueStatus: true, doctorId: true },
        });

        if (!current) {
            return res.status(404).json({ status: "error", message: "Lịch khám không tồn tại" });
        }

        if (current.status !== "IN_PROGRESS") {
            return res.status(400).json({
                status: "error",
                message: "Lịch khám phải ở trạng thái IN_PROGRESS",
            });
        }

        if (current.queueStatus !== "PENDING") {
            return res.status(400).json({
                status: "error",
                message: "Bệnh nhân không ở trạng thái chờ vào phòng khám",
            });
        }

        if (req.user.role === "DOCTOR" && current.doctorId && current.doctorId !== req.user.id) {
            return res.status(403).json({
                status: "error",
                message: "Bạn không có quyền tiếp nhận bệnh nhân này",
            });
        }

        const appointment = await prisma.appointment.update({
            where: { id },
            data: { queueStatus: "CONFIRMED" },
            include: { doctor: true, service: true, medicalRecord: true },
        });

        await notifyAppointmentBooker(appointment, {
            title: "Đã đến lượt khám của bạn",
            body: `Vui lòng di chuyển vào phòng khám${appointment.doctor?.specialization ? `: ${appointment.doctor.specialization}` : ""}. Thời gian: ${formatDateTime(appointment.scheduledDate, appointment.timeSlot)}`,
            type: "APPOINTMENT_PROGRESS",
            data: {
                queueStatus: appointment.queueStatus,
            },
        });

        res.json({ status: "ok", data: appointment });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/appointments/:id/clinic-queue/no-show
// Bác sĩ đánh dấu không thấy bệnh nhân: queueStatus CONFIRMED -> PENDING
appointmentRouter.patch("/:id/clinic-queue/no-show", async (req, res, next) => {
    try {
        if (!req.user || !["DOCTOR", "ADMIN"].includes(req.user.role)) {
            return res.status(403).json({
                status: "error",
                message: "Chỉ bác sĩ có thể đánh dấu bệnh nhân không vào phòng khám",
            });
        }

        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const current = await prisma.appointment.findUnique({
            where: { id },
            select: {
                id: true,
                status: true,
                queueStatus: true,
                doctorId: true,
                userIdBook: true,
                userId: true,
                scheduledDate: true,
                timeSlot: true,
                queuePosition: true,
                appointmentOrder: true,
            },
        });

        if (!current) {
            return res.status(404).json({ status: "error", message: "Lịch khám không tồn tại" });
        }

        if (current.status !== "IN_PROGRESS") {
            return res.status(400).json({
                status: "error",
                message: "Lịch khám phải ở trạng thái IN_PROGRESS",
            });
        }

        if (current.queueStatus !== "CONFIRMED") {
            return res.status(400).json({
                status: "error",
                message: "Chỉ áp dụng khi bệnh nhân đã được gọi vào phòng (CONFIRMED)",
            });
        }

        if (req.user.role === "DOCTOR" && current.doctorId && current.doctorId !== req.user.id) {
            return res.status(403).json({
                status: "error",
                message: "Bạn không có quyền cập nhật lịch khám này",
            });
        }

        const appointment = await prisma.appointment.update({
            where: { id },
            data: { queueStatus: "PENDING" },
            include: { doctor: true, service: true },
        });

        const queueNumber = current.appointmentOrder ?? current.queuePosition;
        await notifyAppointmentBooker(appointment, {
            title: "Chưa thấy bạn tại phòng khám",
            body: `Bạn đã được gọi nhưng chưa vào phòng khám. Số thứ tự ${queueNumber ?? "-"} của bạn vẫn được giữ. Vui lòng đến phòng khám sớm. Thời gian: ${formatDateTime(appointment.scheduledDate, appointment.timeSlot)}`,
            type: "APPOINTMENT_PROGRESS",
            data: {
                queueStatus: appointment.queueStatus,
                queuePosition: queueNumber,
                appointmentOrder: queueNumber,
            },
        });

        res.json({ status: "ok", data: appointment });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/appointments/:id/assign-doctor
// Assign doctor to appointment
appointmentRouter.patch("/:id/assign-doctor", async (req, res, next) => {
    try {
        // Check auth
        if (!req.user || req.user.role !== "ADMIN") {
            return res.status(403).json({
                status: "error",
                message: "Chỉ admin có thể gán bác sĩ",
            });
        }

        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const { doctorId } = req.body || {};
        const docId = doctorId ? Number(doctorId) : null;

        if (doctorId !== null && doctorId !== undefined && isNaN(docId)) {
            return res.status(400).json({
                status: "error",
                message: "doctorId phải là một số hoặc null",
            });
        }

        // If doctorId is provided, validate it
        if (docId) {
            const doctor = await prisma.user.findUnique({
                where: { id: docId },
            });

            if (!doctor || doctor.role !== "DOCTOR") {
                return res.status(404).json({
                    status: "error",
                    message: "Bác sĩ không tồn tại",
                });
            }
        }

        // Update appointment
        const appointment = await prisma.appointment.update({
            where: { id },
            data: { doctorId: docId },
            include: {
                doctor: {
                    select: {
                        id: true,
                        fullName: true,
                        specialization: true,
                    },
                },
            },
        });

        res.json({
            status: "ok",
            data: appointment,
        });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/appointments/:id/queue-order
// Update queue position (for drag-drop)
appointmentRouter.patch("/:id/queue-order", async (req, res, next) => {
    try {
        // Check auth
        if (!req.user || req.user.role !== "ADMIN") {
            return res.status(403).json({
                status: "error",
                message: "Chỉ admin có thể cập nhật thứ tự hàng chờ",
            });
        }

        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const { queuePosition, appointmentOrder } = req.body || {};

        const updateData = {};
        if (queuePosition !== undefined && queuePosition !== null) {
            updateData.queuePosition = Number(queuePosition);
        }
        if (appointmentOrder !== undefined && appointmentOrder !== null) {
            updateData.appointmentOrder = Number(appointmentOrder);
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                status: "error",
                message: "queuePosition hoặc appointmentOrder phải được cung cấp",
            });
        }

        const existing = await prisma.appointment.findUnique({
            where: { id },
            select: {
                status: true,
                userIdBook: true,
                userId: true,
                scheduledDate: true,
                timeSlot: true,
                queuePosition: true,
                appointmentOrder: true,
            },
        });

        if (!existing || existing.status !== "IN_PROGRESS") {
            return res.status(400).json({
                status: "error",
                message: "Chỉ có thể sắp xếp hàng phòng khám khi lịch ở IN_PROGRESS",
            });
        }

        const previousPosition = existing.appointmentOrder ?? existing.queuePosition;
        const nextPosition =
            updateData.appointmentOrder ?? updateData.queuePosition ?? previousPosition;

        const appointment = await prisma.appointment.update({
            where: { id },
            data: updateData,
            include: {
                service: {
                    select: {
                        id: true,
                        serviceName: true,
                    },
                },
            },
        });

        if (nextPosition != null && nextPosition !== previousPosition) {
            const body =
                previousPosition != null
                    ? `Số thứ tự của bạn đã được cập nhật từ ${previousPosition} thành ${nextPosition}. Thời gian: ${formatDateTime(appointment.scheduledDate, appointment.timeSlot)}`
                    : `Số thứ tự khám của bạn là ${nextPosition}. Thời gian: ${formatDateTime(appointment.scheduledDate, appointment.timeSlot)}`;

            await notifyAppointmentBooker(appointment, {
                title: "Số thứ tự khám đã thay đổi",
                body,
                type: "APPOINTMENT_PROGRESS",
                data: {
                    queueStatus: appointment.queueStatus,
                    queuePosition: appointment.queuePosition,
                    appointmentOrder: appointment.appointmentOrder,
                    previousPosition,
                },
            });
        }

        res.json({
            status: "ok",
            data: appointment,
        });
    } catch (e) {
        next(e);
    }
});

module.exports = {
    appointmentRouter,
    formatQueueStatus,
    formatDateTime,
    formatStatus,
    ensureDayQueueNormalized,
    notifyAppointmentBooker,
};
