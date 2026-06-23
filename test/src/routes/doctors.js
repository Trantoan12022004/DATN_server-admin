const crypto = require("crypto");
const express = require("express");
const { prisma } = require("../db/prisma");
const { requireRole } = require("../middleware/auth");
const { ensureDayQueueNormalized } = require("./appointment");

const doctorRouter = express.Router();

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function hashPassword(value) {
    return crypto.createHash("sha256").update(value).digest("hex");
}

// GET /api/doctors - list tất cả doctors (admin)
doctorRouter.get("/", requireRole(["ADMIN"]), async (req, res, next) => {
    try {
        const doctors = await prisma.user.findMany({
            where: { role: "DOCTOR" },
            select: {
                id: true,
                fullName: true,
                phone: true,
                email: true,
                specialization: true,
                doctorServices: {
                    select: {
                        service: {
                            select: {
                                id: true,
                                serviceName: true,
                            },
                        },
                    },
                },
                createdAt: true,
            },
            orderBy: { createdAt: "desc" },
        });

        res.json({
            status: "ok",
            data: doctors,
        });
    } catch (e) {
        next(e);
    }
});

// POST /api/doctors - create doctor user (admin)
doctorRouter.post("/", requireRole(["ADMIN"]), async (req, res, next) => {
    try {
        const { fullName, phone, password, email, specialization } = req.body || {};

        if (
            !isNonEmptyString(fullName) ||
            !isNonEmptyString(phone) ||
            !isNonEmptyString(password) ||
            !isNonEmptyString(specialization)
        ) {
            return res.status(400).json({
                status: "error",
                message: "fullName, phone, password, and specialization are required",
            });
        }

        // Check if phone already exists
        const existingUser = await prisma.user.findUnique({
            where: { phone: phone.trim() },
        });

        if (existingUser) {
            return res.status(400).json({
                status: "error",
                message: "Phone số đã tồn tại",
            });
        }

        const user = await prisma.user.create({
            data: {
                fullName: fullName.trim(),
                phone: phone.trim(),
                email: email ? email.trim() : null,
                hashPassword: hashPassword(password.trim()),
                specialization: specialization.trim(),
                role: "DOCTOR",
            },
            select: {
                id: true,
                fullName: true,
                phone: true,
                email: true,
                specialization: true,
                createdAt: true,
            },
        });

        res.json({
            status: "ok",
            data: user,
        });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/doctors/:doctorId/services - assign services to doctor (admin)
doctorRouter.patch("/:doctorId/services", requireRole(["ADMIN"]), async (req, res, next) => {
    try {
        const { doctorId } = req.params;
        const { serviceIds } = req.body || {};

        if (!doctorId) {
            return res.status(400).json({
                status: "error",
                message: "doctorId is required",
            });
        }

        if (!Array.isArray(serviceIds)) {
            return res.status(400).json({
                status: "error",
                message: "serviceIds must be an array",
            });
        }

        const docId = Number(doctorId);
        if (isNaN(docId)) {
            return res.status(400).json({
                status: "error",
                message: "Invalid doctorId",
            });
        }

        // Check if doctor exists
        const doctor = await prisma.user.findUnique({
            where: { id: docId },
        });

        if (!doctor || doctor.role !== "DOCTOR") {
            return res.status(404).json({
                status: "error",
                message: "Bác sĩ không tồn tại",
            });
        }

        // Validate service IDs
        const validServices = await prisma.service.findMany({
            where: { id: { in: serviceIds } },
            select: { id: true },
        });

        const validServiceIds = validServices.map((s) => s.id);
        const invalidIds = serviceIds.filter((id) => !validServiceIds.includes(id));

        if (invalidIds.length > 0) {
            return res.status(400).json({
                status: "error",
                message: `Invalid service IDs: ${invalidIds.join(", ")}`,
            });
        }

        // Remove existing doctor-service relationships
        await prisma.doctorService.deleteMany({
            where: { doctorId: docId },
        });

        // Create new relationships
        const newServices = await prisma.doctorService.createMany({
            data: validServiceIds.map((serviceId) => ({
                doctorId: docId,
                serviceId,
            })),
        });

        // Return updated doctor with services
        const updatedDoctor = await prisma.user.findUnique({
            where: { id: docId },
            select: {
                id: true,
                fullName: true,
                phone: true,
                email: true,
                specialization: true,
                doctorServices: {
                    select: {
                        service: {
                            select: {
                                id: true,
                                serviceName: true,
                            },
                        },
                    },
                },
            },
        });

        res.json({
            status: "ok",
            data: updatedDoctor,
        });
    } catch (e) {
        next(e);
    }
});

// GET /api/doctors/:doctorId/schedule - doctor view lịch hôm nay
doctorRouter.get("/:doctorId/schedule", async (req, res, next) => {
    try {
        const { doctorId } = req.params;
        const { date } = req.query;

        if (!doctorId) {
            return res.status(400).json({
                status: "error",
                message: "doctorId is required",
            });
        }

        const docId = Number(doctorId);
        if (isNaN(docId)) {
            return res.status(400).json({
                status: "error",
                message: "Invalid doctorId",
            });
        }

        // Parse date (format: YYYY-MM-DD)
        let queryDate = new Date();
        if (date) {
            const parsedDate = new Date(date);
            if (!isNaN(parsedDate.getTime())) {
                queryDate = parsedDate;
            }
        }

        // Get start and end of day
        const startOfDay = new Date(queryDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(queryDate);
        endOfDay.setHours(23, 59, 59, 999);

        await ensureDayQueueNormalized(prisma, queryDate);

        // Get doctor's appointments for the day
        const appointments = await prisma.appointment.findMany({
            where: {
                doctorId: docId,
                scheduledDate: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
                status: "IN_PROGRESS",
            },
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
                service: {
                    select: {
                        id: true,
                        serviceName: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        birthDate: true,
                        gender: true,
                    },
                },
                medicalRecord: {
                    select: {
                        id: true,
                        status: true,
                    },
                },
            },
            orderBy: [{ appointmentOrder: "asc" }, { queuePosition: "asc" }],
        });

        const normalizedAppointments = appointments.map((a) =>
            !a.queueStatus ? { ...a, queueStatus: "PENDING" } : a,
        );

        res.json({
            status: "ok",
            data: {
                date: queryDate.toISOString().split("T")[0],
                appointments: normalizedAppointments,
            },
        });
    } catch (e) {
        next(e);
    }
});

// GET /api/doctors/:doctorId/appointments - list appointments of doctor
doctorRouter.get("/:doctorId/appointments", async (req, res, next) => {
    try {
        const { doctorId } = req.params;
        const { status, startDate, endDate, page = "1" } = req.query;

        if (!doctorId) {
            return res.status(400).json({
                status: "error",
                message: "doctorId is required",
            });
        }

        const docId = Number(doctorId);
        if (isNaN(docId)) {
            return res.status(400).json({
                status: "error",
                message: "Invalid doctorId",
            });
        }

        const pageNum = Math.max(1, Number(page) || 1);
        const pageSize = 10;
        const skip = (pageNum - 1) * pageSize;

        // Build where clause
        const where = { doctorId: docId };

        if (status) {
            where.status = status;
        }

        if (startDate || endDate) {
            where.scheduledDate = {};
            if (startDate) {
                const parsed = new Date(startDate);
                if (!isNaN(parsed.getTime())) {
                    where.scheduledDate.gte = parsed;
                }
            }
            if (endDate) {
                const parsed = new Date(endDate);
                if (!isNaN(parsed.getTime())) {
                    parsed.setHours(23, 59, 59, 999);
                    where.scheduledDate.lte = parsed;
                }
            }
        }

        const [appointments, total] = await Promise.all([
            prisma.appointment.findMany({
                where,
                select: {
                    id: true,
                    fullName: true,
                    phone: true,
                    reason: true,
                    timeSlot: true,
                    status: true,
                    scheduledDate: true,
                    queuePosition: true,
                    appointmentOrder: true,
                    service: {
                        select: {
                            id: true,
                            serviceName: true,
                        },
                    },
                    medicalRecord: {
                        select: {
                            id: true,
                            status: true,
                        },
                    },
                },
                orderBy: [{ scheduledDate: "desc" }, { appointmentOrder: "asc" }],
                skip,
                take: pageSize,
            }),
            prisma.appointment.count({ where }),
        ]);

        res.json({
            status: "ok",
            data: appointments,
            pagination: {
                page: pageNum,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        });
    } catch (e) {
        next(e);
    }
});

module.exports = { doctorRouter };
