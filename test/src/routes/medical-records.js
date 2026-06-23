const express = require("express");
const { prisma } = require("../db/prisma");
const { requireRole } = require("../middleware/auth");
const { notifyAppointmentBooker, formatDateTime, formatStatus } = require("./appointment");

const medicalRecordsRouter = express.Router();

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function parseDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

// GET /api/medical-records - list all medical records
medicalRecordsRouter.get("/", async (req, res, next) => {
    try {
        const { status } = req.query;

        const medicalRecords = await prisma.medicalRecord.findMany({
            where: status ? { status } : {},
            select: {
                id: true,
                medicalRecordName: true,
                sid: true,
                visitDate: true,
                status: true,
                approvalNote: true,
                doctor: {
                    select: {
                        id: true,
                        fullName: true,
                        specialization: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        phone: true,
                    },
                },
                appointment: {
                    select: {
                        id: true,
                        timeSlot: true,
                        service: {
                            select: {
                                id: true,
                                serviceName: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        res.json({
            status: "ok",
            data: medicalRecords,
        });
    } catch (e) {
        next(e);
    }
});

// GET /api/medical-records/appointment/:appointmentId - get medical record by appointmentId
medicalRecordsRouter.get("/appointment/:appointmentId", async (req, res, next) => {
    try {
        const { appointmentId } = req.params;
        const appId = Number(appointmentId);
        if (isNaN(appId)) {
            return res.status(400).json({
                status: "error",
                message: "Invalid appointmentId",
            });
        }

        const medicalRecord = await prisma.medicalRecord.findUnique({
            where: { appointmentId: appId },
            select: {
                id: true,
                medicalRecordName: true,
                sid: true,
                visitDate: true,
                symptoms: true,
                clinicalNote: true,
                conclusion: true,
                note: true,
                status: true,
                approvalNote: true,
                labResults: {
                    select: {
                        id: true,
                        testName: true,
                        resultValue: true,
                        normalRange: true,
                        unit: true,
                    },
                },
                imagingResults: {
                    select: {
                        id: true,
                        imageUrls: true,
                        resultText: true,
                        conclusionText: true,
                    },
                },
                treatmentPlan: {
                    select: {
                        id: true,
                        title: true,
                        treatmentGoal: true,
                        instructions: true,
                        followUpDate: true,
                        doctorNote: true,
                        status: true,
                    },
                },
                prescription: {
                    select: {
                        id: true,
                        prescribedBy: true,
                        prescriptionDate: true,
                        medicines: true,
                        generalAdvice: true,
                        status: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        fullName: true,
                        specialization: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        phone: true,
                    },
                },
                appointment: {
                    select: {
                        id: true,
                        fullName: true,
                        phone: true,
                        timeSlot: true,
                        status: true,
                        queueStatus: true,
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

        if (!medicalRecord) {
            return res.status(404).json({
                status: "error",
                message: "Bệnh án không tồn tại",
            });
        }

        res.json({
            status: "ok",
            data: medicalRecord,
        });
    } catch (e) {
        next(e);
    }
});

async function resolveAppointmentUserId(appointmentId) {
    const appointment = await prisma.appointment.findUnique({
        where: { id: appointmentId },
        select: { userId: true, phone: true },
    });

    if (!appointment) return null;
    if (appointment.userId) return appointment.userId;

    if (isNonEmptyString(appointment.phone)) {
        const user = await prisma.user.findFirst({
            where: { phone: appointment.phone.trim() },
            select: { id: true },
        });
        if (user) return user.id;
    }

    return null;
}

// POST /api/medical-records/:appointmentId/start - bác sĩ tiếp nhận, tạo MedicalRecord khi đang chờ khám
medicalRecordsRouter.post(
    "/:appointmentId/start",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const { appointmentId } = req.params;
            const appId = Number(appointmentId);
            if (isNaN(appId)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid appointmentId",
                });
            }

            // Get appointment
            const appointment = await prisma.appointment.findUnique({
                where: { id: appId },
                select: {
                    id: true,
                    userId: true,
                    doctorId: true,
                    status: true,
                    queueStatus: true,
                    medicalRecord: { select: { id: true } },
                },
            });

            if (!appointment) {
                return res.status(404).json({
                    status: "error",
                    message: "Lịch khám không tồn tại",
                });
            }

            if (appointment.status !== "IN_PROGRESS") {
                return res.status(400).json({
                    status: "error",
                    message: "Lịch khám phải ở trạng thái IN_PROGRESS",
                });
            }

            if (appointment.queueStatus !== "CONFIRMED") {
                return res.status(400).json({
                    status: "error",
                    message: "Bác sĩ phải tiếp nhận bệnh nhân (queue CONFIRMED) trước khi tạo bệnh án",
                });
            }

            if (
                req.user.role === "DOCTOR" &&
                appointment.doctorId &&
                appointment.doctorId !== req.user.id
            ) {
                return res.status(403).json({
                    status: "error",
                    message: "Bạn không có quyền tạo bệnh án cho lịch khám này",
                });
            }

            if (appointment.medicalRecord) {
                return res.json({
                    status: "ok",
                    data: appointment.medicalRecord,
                });
            }

            const resolvedUserId = await resolveAppointmentUserId(appId);
            if (!resolvedUserId) {
                return res.status(400).json({
                    status: "error",
                    message:
                        "Không tìm thấy tài khoản bệnh nhân. Vui lòng đảm bảo lịch khám có userId hoặc SĐT khớp với tài khoản hệ thống.",
                });
            }

            const resolvedDoctorId =
                appointment.doctorId || (req.user.role === "DOCTOR" ? req.user.id : null);

            // Create medical record
            const [medicalRecord] = await prisma.$transaction([
                prisma.medicalRecord.create({
                    data: {
                        medicalRecordName: `Bệnh án ${appointment.id}`,
                        sid: `BAN-${appointment.id}-${Date.now()}`,
                        visitDate: new Date(),
                        userId: resolvedUserId,
                        doctorId: resolvedDoctorId,
                        appointmentId: appId,
                        status: "DRAFT",
                    },
                    select: {
                        id: true,
                        medicalRecordName: true,
                        sid: true,
                        status: true,
                        createdAt: true,
                    },
                }),
                prisma.appointment.update({
                    where: { id: appId },
                    data: { queueStatus: "IN_PROGRESS" },
                }),
            ]);

            res.json({
                status: "ok",
                data: medicalRecord,
            });
        } catch (e) {
            next(e);
        }
    },
);

// PATCH /api/medical-records/:medicalRecordId - update medical record fields (doctor)
medicalRecordsRouter.patch(
    "/:medicalRecordId",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const { medicalRecordId } = req.params;
            const { symptoms, clinicalNote, conclusion, status } = req.body || {};

            const mrId = Number(medicalRecordId);
            if (isNaN(mrId)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid medicalRecordId",
                });
            }

            // Get medical record
            const medicalRecord = await prisma.medicalRecord.findUnique({
                where: { id: mrId },
                select: { id: true, status: true, doctorId: true },
            });

            if (!medicalRecord) {
                return res.status(404).json({
                    status: "error",
                    message: "Bệnh án không tồn tại",
                });
            }

            if (medicalRecord.status === "APPROVED" || medicalRecord.status === "PENDING_APPROVAL") {
                return res.status(400).json({
                    status: "error",
                    message: "Không thể chỉnh sửa bệnh án đang chờ hoặc đã được phê duyệt",
                });
            }

            if (
                req.user.role === "DOCTOR" &&
                medicalRecord.doctorId &&
                medicalRecord.doctorId !== req.user.id
            ) {
                return res.status(403).json({
                    status: "error",
                    message: "Bạn không có quyền chỉnh sửa bệnh án này",
                });
            }

            const updateData = {};
            if (Array.isArray(symptoms)) {
                updateData.symptoms = symptoms;
            }
            if (clinicalNote !== undefined) {
                updateData.clinicalNote = isNonEmptyString(clinicalNote)
                    ? clinicalNote.trim()
                    : null;
            }
            if (conclusion !== undefined) {
                updateData.conclusion = isNonEmptyString(conclusion) ? conclusion.trim() : null;
            }
            if (status) {
                const allowedStatuses = ["DRAFT", "PENDING_APPROVAL"];
                if (!allowedStatuses.includes(status)) {
                    return res.status(400).json({
                        status: "error",
                        message: "status không hợp lệ",
                    });
                }
                if (
                    status === "PENDING_APPROVAL" &&
                    !["DRAFT", "REJECTED"].includes(medicalRecord.status)
                ) {
                    return res.status(400).json({
                        status: "error",
                        message: "Chỉ có thể gửi phê duyệt từ trạng thái DRAFT hoặc REJECTED",
                    });
                }
                if (status === "DRAFT" && medicalRecord.status === "REJECTED") {
                    updateData.approvalNote = null;
                }
                updateData.status = status;
            }
            if (req.user.role === "DOCTOR" && !medicalRecord.doctorId) {
                updateData.doctorId = req.user.id;
            }

            const updated = await prisma.medicalRecord.update({
                where: { id: mrId },
                data: updateData,
                select: {
                    id: true,
                    medicalRecordName: true,
                    symptoms: true,
                    clinicalNote: true,
                    conclusion: true,
                    status: true,
                    appointmentId: true,
                    updatedAt: true,
                },
            });

            if (status === "PENDING_APPROVAL" && updated.appointmentId) {
                await prisma.appointment.update({
                    where: { id: updated.appointmentId },
                    data: { queueStatus: "COMPLETED" },
                });
            }

            res.json({
                status: "ok",
                data: updated,
            });
        } catch (e) {
            next(e);
        }
    },
);

// GET /api/medical-records/:medicalRecordId - get medical record
medicalRecordsRouter.get("/:medicalRecordId", async (req, res, next) => {
    try {
        const { medicalRecordId } = req.params;
        const mrId = Number(medicalRecordId);
        if (isNaN(mrId)) {
            return res.status(400).json({
                status: "error",
                message: "Invalid medicalRecordId",
            });
        }

        const medicalRecord = await prisma.medicalRecord.findUnique({
            where: { id: mrId },
            select: {
                id: true,
                medicalRecordName: true,
                sid: true,
                visitDate: true,
                symptoms: true,
                clinicalNote: true,
                conclusion: true,
                note: true,
                status: true,
                approvalNote: true,
                labResults: {
                    select: {
                        id: true,
                        testName: true,
                        resultValue: true,
                        normalRange: true,
                        unit: true,
                    },
                },
                imagingResults: {
                    select: {
                        id: true,
                        imageUrls: true,
                        resultText: true,
                        conclusionText: true,
                    },
                },
                treatmentPlan: {
                    select: {
                        id: true,
                        title: true,
                        treatmentGoal: true,
                        instructions: true,
                        followUpDate: true,
                        doctorNote: true,
                        status: true,
                    },
                },
                prescription: {
                    select: {
                        id: true,
                        prescribedBy: true,
                        prescriptionDate: true,
                        medicines: true,
                        generalAdvice: true,
                        status: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        fullName: true,
                        specialization: true,
                    },
                },
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        phone: true,
                        birthDate: true,
                        gender: true,
                    },
                },
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!medicalRecord) {
            return res.status(404).json({
                status: "error",
                message: "Bệnh án không tồn tại",
            });
        }

        res.json({
            status: "ok",
            data: medicalRecord,
        });
    } catch (e) {
        next(e);
    }
});

// POST /api/treatment-plans - create treatment plan
medicalRecordsRouter.post(
    "/treatment-plans",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const {
                medicalRecordId,
                title,
                treatmentGoal,
                instructions,
                followUpDate,
                doctorNote,
            } = req.body || {};

            const mrId = Number(medicalRecordId);
            if (isNaN(mrId)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid medicalRecordId",
                });
            }

            if (!isNonEmptyString(title) || !isNonEmptyString(treatmentGoal)) {
                return res.status(400).json({
                    status: "error",
                    message: "title and treatmentGoal are required",
                });
            }

            // Check if medical record exists
            const medicalRecord = await prisma.medicalRecord.findUnique({
                where: { id: mrId },
            });

            if (!medicalRecord) {
                return res.status(404).json({
                    status: "error",
                    message: "Bệnh án không tồn tại",
                });
            }

            // Check if treatment plan already exists
            const existing = await prisma.treatmentPlan.findUnique({
                where: { medicalRecordId: mrId },
            });

            if (existing) {
                return res.status(400).json({
                    status: "error",
                    message: "Phác đồ điều trị đã tồn tại cho bệnh án này",
                });
            }

            const followUpParsed = parseDate(followUpDate);

            const treatmentPlan = await prisma.treatmentPlan.create({
                data: {
                    medicalRecordId: mrId,
                    title: title.trim(),
                    treatmentGoal: treatmentGoal.trim(),
                    instructions: Array.isArray(instructions) ? instructions : [],
                    followUpDate: followUpParsed,
                    doctorNote: isNonEmptyString(doctorNote) ? doctorNote.trim() : null,
                    status: "DRAFT",
                },
                select: {
                    id: true,
                    title: true,
                    treatmentGoal: true,
                    instructions: true,
                    followUpDate: true,
                    doctorNote: true,
                    status: true,
                    createdAt: true,
                },
            });

            res.json({
                status: "ok",
                data: treatmentPlan,
            });
        } catch (e) {
            next(e);
        }
    },
);

// PATCH /api/treatment-plans/:planId - update treatment plan
medicalRecordsRouter.patch(
    "/treatment-plans/:planId",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const { planId } = req.params;
            const { title, treatmentGoal, instructions, followUpDate, doctorNote } = req.body || {};

            const tpId = Number(planId);
            if (isNaN(tpId)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid planId",
                });
            }

            const treatmentPlan = await prisma.treatmentPlan.findUnique({
                where: { id: tpId },
            });

            if (!treatmentPlan) {
                return res.status(404).json({
                    status: "error",
                    message: "Phác đồ không tồn tại",
                });
            }

            const updateData = {};
            if (isNonEmptyString(title)) updateData.title = title.trim();
            if (isNonEmptyString(treatmentGoal)) updateData.treatmentGoal = treatmentGoal.trim();
            if (Array.isArray(instructions)) updateData.instructions = instructions;
            if (followUpDate) updateData.followUpDate = parseDate(followUpDate);
            if (isNonEmptyString(doctorNote)) updateData.doctorNote = doctorNote.trim();

            const updated = await prisma.treatmentPlan.update({
                where: { id: tpId },
                data: updateData,
                select: {
                    id: true,
                    title: true,
                    treatmentGoal: true,
                    instructions: true,
                    followUpDate: true,
                    doctorNote: true,
                    status: true,
                    updatedAt: true,
                },
            });

            res.json({
                status: "ok",
                data: updated,
            });
        } catch (e) {
            next(e);
        }
    },
);

// POST /api/prescriptions - create prescription
medicalRecordsRouter.post(
    "/prescriptions",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const { medicalRecordId, prescribedBy, medicines, generalAdvice } = req.body || {};

            const mrId = Number(medicalRecordId);
            if (isNaN(mrId)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid medicalRecordId",
                });
            }

            if (!isNonEmptyString(prescribedBy)) {
                return res.status(400).json({
                    status: "error",
                    message: "prescribedBy is required",
                });
            }

            // Check if medical record exists
            const medicalRecord = await prisma.medicalRecord.findUnique({
                where: { id: mrId },
            });

            if (!medicalRecord) {
                return res.status(404).json({
                    status: "error",
                    message: "Bệnh án không tồn tại",
                });
            }

            // Check if prescription already exists
            const existing = await prisma.prescription.findUnique({
                where: { medicalRecordId: mrId },
            });

            if (existing) {
                return res.status(400).json({
                    status: "error",
                    message: "Đơn thuốc đã tồn tại cho bệnh án này",
                });
            }

            const prescription = await prisma.prescription.create({
                data: {
                    medicalRecordId: mrId,
                    prescribedBy: prescribedBy.trim(),
                    medicines: Array.isArray(medicines) ? medicines : [],
                    generalAdvice: isNonEmptyString(generalAdvice) ? generalAdvice.trim() : null,
                    status: "DRAFT",
                },
                select: {
                    id: true,
                    prescribedBy: true,
                    prescriptionDate: true,
                    medicines: true,
                    generalAdvice: true,
                    status: true,
                    createdAt: true,
                },
            });

            res.json({
                status: "ok",
                data: prescription,
            });
        } catch (e) {
            next(e);
        }
    },
);

// PATCH /api/prescriptions/:prescriptionId - update prescription
medicalRecordsRouter.patch(
    "/prescriptions/:prescriptionId",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const { prescriptionId } = req.params;
            const { prescribedBy, medicines, generalAdvice } = req.body || {};

            const psId = Number(prescriptionId);
            if (isNaN(psId)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid prescriptionId",
                });
            }

            const prescription = await prisma.prescription.findUnique({
                where: { id: psId },
            });

            if (!prescription) {
                return res.status(404).json({
                    status: "error",
                    message: "Đơn thuốc không tồn tại",
                });
            }

            const updateData = {};
            if (isNonEmptyString(prescribedBy)) updateData.prescribedBy = prescribedBy.trim();
            if (Array.isArray(medicines)) updateData.medicines = medicines;
            if (isNonEmptyString(generalAdvice)) updateData.generalAdvice = generalAdvice.trim();

            const updated = await prisma.prescription.update({
                where: { id: psId },
                data: updateData,
                select: {
                    id: true,
                    prescribedBy: true,
                    prescriptionDate: true,
                    medicines: true,
                    generalAdvice: true,
                    status: true,
                    updatedAt: true,
                },
            });

            res.json({
                status: "ok",
                data: updated,
            });
        } catch (e) {
            next(e);
        }
    },
);

// POST /api/medical-records/lab-results - thêm kết quả xét nghiệm
medicalRecordsRouter.post(
    "/lab-results",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const { medicalRecordId, testName, resultValue, normalRange, unit } = req.body || {};
            const mrId = Number(medicalRecordId);

            if (!Number.isFinite(mrId) || !isNonEmptyString(testName)) {
                return res.status(400).json({
                    status: "error",
                    message: "medicalRecordId và testName là bắt buộc",
                });
            }

            const medicalRecord = await prisma.medicalRecord.findUnique({
                where: { id: mrId },
                select: { id: true, doctorId: true, status: true },
            });

            if (!medicalRecord) {
                return res.status(404).json({
                    status: "error",
                    message: "Bệnh án không tồn tại",
                });
            }

            if (medicalRecord.status === "APPROVED" || medicalRecord.status === "REJECTED") {
                return res.status(400).json({
                    status: "error",
                    message: "Không thể chỉnh sửa bệnh án đã được phê duyệt/từ chối",
                });
            }

            const labResult = await prisma.labResult.create({
                data: {
                    medicalRecordId: mrId,
                    testName: testName.trim(),
                    resultValue: isNonEmptyString(resultValue) ? resultValue.trim() : null,
                    normalRange: isNonEmptyString(normalRange) ? normalRange.trim() : null,
                    unit: isNonEmptyString(unit) ? unit.trim() : null,
                },
            });

            res.json({ status: "ok", data: labResult });
        } catch (e) {
            next(e);
        }
    },
);

// DELETE /api/medical-records/lab-results/:id
medicalRecordsRouter.delete(
    "/lab-results/:id",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            if (!Number.isFinite(id)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid lab result id",
                });
            }

            await prisma.labResult.delete({ where: { id } });
            res.json({ status: "ok", message: "Đã xóa kết quả xét nghiệm" });
        } catch (e) {
            next(e);
        }
    },
);

// POST /api/medical-records/imaging-results - thêm kết quả hình ảnh
medicalRecordsRouter.post(
    "/imaging-results",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const { medicalRecordId, imageUrls, resultText, conclusionText } = req.body || {};
            const mrId = Number(medicalRecordId);

            if (!Number.isFinite(mrId)) {
                return res.status(400).json({
                    status: "error",
                    message: "medicalRecordId là bắt buộc",
                });
            }

            const medicalRecord = await prisma.medicalRecord.findUnique({
                where: { id: mrId },
                select: { id: true, status: true },
            });

            if (!medicalRecord) {
                return res.status(404).json({
                    status: "error",
                    message: "Bệnh án không tồn tại",
                });
            }

            if (medicalRecord.status === "APPROVED" || medicalRecord.status === "REJECTED") {
                return res.status(400).json({
                    status: "error",
                    message: "Không thể chỉnh sửa bệnh án đã được phê duyệt/từ chối",
                });
            }

            const imagingResult = await prisma.imagingResult.create({
                data: {
                    medicalRecordId: mrId,
                    imageUrls: Array.isArray(imageUrls) ? imageUrls : [],
                    resultText: isNonEmptyString(resultText) ? resultText.trim() : null,
                    conclusionText: isNonEmptyString(conclusionText)
                        ? conclusionText.trim()
                        : null,
                },
            });

            res.json({ status: "ok", data: imagingResult });
        } catch (e) {
            next(e);
        }
    },
);

// DELETE /api/medical-records/imaging-results/:id
medicalRecordsRouter.delete(
    "/imaging-results/:id",
    requireRole(["DOCTOR", "ADMIN"]),
    async (req, res, next) => {
        try {
            const id = Number(req.params.id);
            if (!Number.isFinite(id)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid imaging result id",
                });
            }

            await prisma.imagingResult.delete({ where: { id } });
            res.json({ status: "ok", message: "Đã xóa kết quả hình ảnh" });
        } catch (e) {
            next(e);
        }
    },
);

// PATCH /api/medical-records/:medicalRecordId/approve - admin phê duyệt
medicalRecordsRouter.patch(
    "/:medicalRecordId/approve",
    requireRole(["ADMIN"]),
    async (req, res, next) => {
        try {
            const { medicalRecordId } = req.params;
            const { approvalStatus, approvalNote } = req.body || {};

            const mrId = Number(medicalRecordId);
            if (isNaN(mrId)) {
                return res.status(400).json({
                    status: "error",
                    message: "Invalid medicalRecordId",
                });
            }

            if (!["APPROVED", "REJECTED"].includes(approvalStatus)) {
                return res.status(400).json({
                    status: "error",
                    message: "approvalStatus phải là APPROVED hoặc REJECTED",
                });
            }

            // Get medical record with appointment
            const medicalRecord = await prisma.medicalRecord.findUnique({
                where: { id: mrId },
                select: {
                    id: true,
                    status: true,
                    appointmentId: true,
                    doctorId: true,
                    appointment: {
                        select: {
                            id: true,
                            status: true,
                            userIdBook: true,
                            userId: true,
                            scheduledDate: true,
                            timeSlot: true,
                        },
                    },
                },
            });

            if (!medicalRecord) {
                return res.status(404).json({
                    status: "error",
                    message: "Bệnh án không tồn tại",
                });
            }

            if (medicalRecord.status !== "PENDING_APPROVAL") {
                return res.status(400).json({
                    status: "error",
                    message: "Chỉ có thể duyệt bệnh án đang chờ phê duyệt",
                });
            }

            // Update medical record
            const updated = await prisma.medicalRecord.update({
                where: { id: mrId },
                data: {
                    status: approvalStatus,
                    approvalNote: isNonEmptyString(approvalNote) ? approvalNote.trim() : null,
                },
                select: {
                    id: true,
                    status: true,
                    approvalNote: true,
                },
            });

            if (approvalStatus === "APPROVED" && medicalRecord.appointmentId) {
                const appointment = await prisma.appointment.update({
                    where: { id: medicalRecord.appointmentId },
                    data: {
                        status: "COMPLETED",
                        queueStatus: "COMPLETED",
                    },
                });

                await notifyAppointmentBooker(appointment, {
                    title: "Lịch khám đã hoàn thành",
                    body: `Kết quả khám đã được phê duyệt. Trạng thái: ${formatStatus(appointment.status)}. Thời gian: ${formatDateTime(appointment.scheduledDate, appointment.timeSlot)}`,
                    type: "APPOINTMENT_STATUS",
                    data: {
                        queueStatus: appointment.queueStatus,
                        medicalRecordId: mrId,
                    },
                });
            }

            res.json({
                status: "ok",
                data: updated,
            });
        } catch (e) {
            next(e);
        }
    },
);

module.exports = { medicalRecordsRouter };
