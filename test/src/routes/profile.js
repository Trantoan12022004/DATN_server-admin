const express = require("express");
const { prisma } = require("../db/prisma");
const { createNotification } = require("../utils/notificationService");

const profileRouter = express.Router();

const VALID_GENDERS = ["MALE", "FEMALE", "OTHER", "UNKNOWN", "ALL"];
const VALID_RELATION_TYPES = [
    "GRANDFATHER_PATERNAL",
    "GRANDFATHER_MATERNAL",
    "GRANDMOTHER_PATERNAL",
    "GRANDMOTHER_MATERNAL",
    "FATHER",
    "MOTHER",
    "SPOUSE_HUSBAND",
    "SPOUSE_WIFE",
    "CHILD",
    "OLDER_BROTHER",
    "OLDER_SISTER",
    "YOUNGER_SIBLING",
    "GRANDCHILD",
];

const RELATION_REVERSE_MAP = {
    CHILD: "FATHER",
    FATHER: "CHILD",
    MOTHER: "CHILD",
    SPOUSE_HUSBAND: "SPOUSE_WIFE",
    SPOUSE_WIFE: "SPOUSE_HUSBAND",
    OLDER_BROTHER: "YOUNGER_SIBLING",
    OLDER_SISTER: "YOUNGER_SIBLING",
    YOUNGER_SIBLING: "OLDER_BROTHER",
};

const RELATION_LABELS = {
    ME: "Tôi",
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

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function parseDate(value) {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeGender(value) {
    if (!value) return undefined;
    const normalized = String(value).trim().toUpperCase();
    return VALID_GENDERS.includes(normalized) ? normalized : null;
}

function normalizeRelationType(value) {
    if (!value) return undefined;
    const normalized = String(value).trim().toUpperCase();
    return VALID_RELATION_TYPES.includes(normalized) ? normalized : null;
}

function hashPassword(value) {
    const crypto = require("crypto");
    return crypto.createHash("sha256").update(value).digest("hex");
}

function resolveHashPassword(plainPassword, preHashedPassword) {
    if (isNonEmptyString(plainPassword)) {
        return hashPassword(plainPassword.trim());
    }
    if (isNonEmptyString(preHashedPassword)) {
        return preHashedPassword.trim();
    }
    return hashPassword("123456");
}

// POST /api/profile/users
// Create customer profile
profileRouter.post("/users", async (req, res, next) => {
    try {
        const {
            fullName,
            phone,
            email,
            password,
            hashPassword,
            birthDate,
            gender,
            avatarUrl,
            province,
            district,
            ward,
            addressDetail,
            relation,
        } = req.body || {};

        if (!isNonEmptyString(fullName) || !isNonEmptyString(phone)) {
            return res.status(400).json({
                status: "error",
                message: "fullName and phone are required",
            });
        }

        const resolvedHashPassword = resolveHashPassword(password, hashPassword);

        const parsedBirthDate = parseDate(birthDate);
        if (birthDate && parsedBirthDate === null) {
            return res.status(400).json({ status: "error", message: "birthDate is invalid" });
        }

        const normalizedGender = normalizeGender(gender);
        if (gender && normalizedGender === null) {
            return res.status(400).json({
                status: "error",
                message: "gender is invalid",
                valid: VALID_GENDERS,
            });
        }

        const existing = await prisma.user.findUnique({
            where: { phone: phone.trim() },
            select: { id: true },
        });

        if (existing) {
            return res.status(409).json({ status: "error", message: "phone already exists" });
        }

        const user = await prisma.user.create({
            data: {
                fullName: fullName.trim(),
                phone: phone.trim(),
                email: email || undefined,
                hashPassword: resolvedHashPassword,
                role: "USER",
                birthDate: parsedBirthDate || undefined,
                gender: normalizedGender || undefined,
                avatarUrl: avatarUrl || undefined,
                province: province || undefined,
                district: district || undefined,
                ward: ward || undefined,
                addressDetail: addressDetail || undefined,
            },
        });

        if (relation) {
            const relationType = normalizeRelationType(relation.type);
            const toUserId = Number(relation.toUserId);
            const createReverse = Boolean(relation.createReverse);

            if (!Number.isFinite(toUserId) || !relationType) {
                return res.status(400).json({
                    status: "error",
                    message: "relation.toUserId or relation.type is invalid",
                    valid: VALID_RELATION_TYPES,
                });
            }

            const targetUser = await prisma.user.findUnique({
                where: { id: toUserId },
                select: { id: true },
            });

            if (!targetUser) {
                return res.status(404).json({
                    status: "error",
                    message: "related user not found",
                });
            }

            await prisma.userRelation.create({
                data: {
                    fromUserId: targetUser.id,
                    toUserId: user.id,
                    type: relationType,
                    note: isNonEmptyString(relation.note) ? relation.note.trim() : undefined,
                },
            });

            if (createReverse) {
                const reverseType = RELATION_REVERSE_MAP[relationType];
                if (reverseType) {
                    await prisma.userRelation.create({
                        data: {
                            fromUserId: user.id,
                            toUserId: targetUser.id,
                            type: reverseType,
                            note: isNonEmptyString(relation.note)
                                ? relation.note.trim()
                                : undefined,
                        },
                    });
                }
            }
        }

        res.json({ status: "ok", data: user });
    } catch (e) {
        next(e);
    }
});

// DELETE /api/profile/users/:id
profileRouter.delete("/users/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        // Consider soft-delete in real apps; here we delete.
        await prisma.user.delete({ where: { id } });
        res.json({ status: "ok" });
    } catch (e) {
        next(e);
    }
});

// GET /api/profile/users
// List users (basic)
profileRouter.get("/users", async (req, res, next) => {
    try {
        const q = String(req.query.q || "").trim();
        const where = q
            ? {
                  OR: [
                      { fullName: { contains: q, mode: "insensitive" } },
                      { phone: { contains: q } },
                      { email: { contains: q, mode: "insensitive" } },
                  ],
              }
            : {};

        const users = await prisma.user.findMany({
            where: { ...where, role: "USER" },
            orderBy: { id: "desc" },
            select: { id: true, fullName: true, phone: true, email: true, role: true },
        });

        res.json({ status: "ok", data: users });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/profile/users/:id
// Update patient profile
profileRouter.patch("/users/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const {
            fullName,
            email,
            birthDate,
            gender,
            avatarUrl,
            province,
            district,
            ward,
            addressDetail,
        } = req.body || {};

        const parsedBirthDate = parseDate(birthDate);
        if (birthDate && parsedBirthDate === null) {
            return res.status(400).json({ status: "error", message: "birthDate is invalid" });
        }

        const normalizedGender = normalizeGender(gender);
        if (gender && normalizedGender === null) {
            return res.status(400).json({
                status: "error",
                message: "gender is invalid",
                valid: VALID_GENDERS,
            });
        }

        const user = await prisma.user.update({
            where: { id },
            data: {
                fullName: isNonEmptyString(fullName) ? fullName.trim() : undefined,
                email: email ?? undefined,
                birthDate: parsedBirthDate || undefined,
                gender: normalizedGender || undefined,
                avatarUrl: avatarUrl || undefined,
                province: province || undefined,
                district: district || undefined,
                ward: ward || undefined,
                addressDetail: addressDetail || undefined,
            },
        });

        res.json({ status: "ok", data: user });
    } catch (e) {
        next(e);
    }
});

// GET /api/profile/users/:id?includeRecords=true&includeResults=false
// Get patient profile
profileRouter.get("/users/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const includeRecords = String(req.query.includeRecords || "false").toLowerCase() === "true";
        const includeResults = String(req.query.includeResults || "false").toLowerCase() === "true";

        const user = await prisma.user.findUnique({
            where: { id },
            include: includeRecords
                ? {
                      medicalRecords: {
                          orderBy: { visitDate: "desc" },
                          include: includeResults
                              ? { labResults: true, imagingResults: true }
                              : undefined,
                      },
                  }
                : undefined,
        });

        if (!user) {
            return res.status(404).json({ status: "error", message: "user not found" });
        }

        res.json({ status: "ok", data: user });
    } catch (e) {
        next(e);
    }
});

// GET /api/profile/users/:id/family?direction=all
// List family members
profileRouter.get("/users/:id/family", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const direction = String(req.query.direction || "all").toLowerCase();
        const where =
            direction === "from"
                ? { fromUserId: id }
                : direction === "to"
                  ? { toUserId: id }
                  : { OR: [{ fromUserId: id }, { toUserId: id }] };

        const user = await prisma.user.findUnique({
            where: { id },
            select: {
                id: true,
                fullName: true,
                phone: true,
                gender: true,
                birthDate: true,
                avatarUrl: true,
                addressDetail: true,
                province: true,
                district: true,
                ward: true,
            },
        });

        if (!user) {
            return res.status(404).json({ status: "error", message: "user not found" });
        }

        const relations = await prisma.userRelation.findMany({
            where,
            include: {
                fromUser: {
                    select: {
                        id: true,
                        fullName: true,
                        phone: true,
                        gender: true,
                        birthDate: true,
                        avatarUrl: true,
                    },
                },
                toUser: {
                    select: {
                        id: true,
                        fullName: true,
                        phone: true,
                        gender: true,
                        birthDate: true,
                        avatarUrl: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        const membersById = new Map();
        membersById.set(user.id, {
            ...user,
            relationType: "ME",
            relationLabel: RELATION_LABELS.ME,
        });

        for (const relation of relations) {
            const isFrom = relation.fromUserId === id;
            const member = isFrom ? relation.toUser : relation.fromUser;
            if (!member) continue;

            if (!membersById.has(member.id) || isFrom) {
                const relationType = isFrom
                    ? relation.type
                    : RELATION_REVERSE_MAP[relation.type] || relation.type;
                membersById.set(member.id, {
                    ...member,
                    relationType,
                    relationLabel: RELATION_LABELS[relationType] || relationType,
                });
            }
        }

        res.json({ status: "ok", data: Array.from(membersById.values()) });
    } catch (e) {
        next(e);
    }
});

// POST /api/profile/medical-records
// Create medical record
profileRouter.post("/medical-records", async (req, res, next) => {
    try {
        const {
            userId,
            phone,
            appointmentId,
            medicalRecordName,
            sid,
            visitDate,
            note,
            labResults,
            imagingResults,
        } = req.body || {};

        if (!isNonEmptyString(medicalRecordName) || !isNonEmptyString(sid)) {
            return res.status(400).json({
                status: "error",
                message: "medicalRecordName and sid are required",
            });
        }

        const resolvedAppointmentId = Number(appointmentId);
        if (!Number.isFinite(resolvedAppointmentId)) {
            return res.status(400).json({
                status: "error",
                message: "appointmentId is required",
            });
        }

        const appointment = await prisma.appointment.findUnique({
            where: { id: resolvedAppointmentId },
            select: { id: true, status: true, userId: true, scheduledDate: true },
        });

        if (!appointment) {
            return res.status(404).json({ status: "error", message: "appointment not found" });
        }

        if (appointment.status !== "COMPLETED") {
            return res.status(400).json({
                status: "error",
                message: "appointment must be completed before creating medical records",
            });
        }

        const parsedVisitDate = parseDate(visitDate) || appointment.scheduledDate;
        if (!parsedVisitDate) {
            return res.status(400).json({ status: "error", message: "visitDate is invalid" });
        }

        let resolvedUserId = Number(userId);
        if (!Number.isFinite(resolvedUserId) && isNonEmptyString(phone)) {
            const user = await prisma.user.findUnique({
                where: { phone: phone.trim() },
                select: { id: true },
            });
            if (!user) {
                return res.status(404).json({ status: "error", message: "user not found" });
            }
            resolvedUserId = user.id;
        }

        if (!Number.isFinite(resolvedUserId) && Number.isFinite(appointment.userId)) {
            resolvedUserId = appointment.userId;
        }

        if (!Number.isFinite(resolvedUserId)) {
            return res
                .status(400)
                .json({ status: "error", message: "userId or phone is required" });
        }

        if (Number.isFinite(appointment.userId) && appointment.userId !== resolvedUserId) {
            return res.status(400).json({
                status: "error",
                message: "appointment does not belong to this user",
            });
        }

        const existingByAppointment = await prisma.medicalRecord.findFirst({
            where: { appointmentId: appointment.id },
            select: { id: true },
        });

        if (existingByAppointment) {
            return res.status(409).json({
                status: "error",
                message: "medical record already exists for this appointment",
            });
        }

        const record = await prisma.medicalRecord.create({
            data: {
                medicalRecordName: medicalRecordName.trim(),
                sid: sid.trim(),
                visitDate: parsedVisitDate,
                note: isNonEmptyString(note) ? note.trim() : undefined,
                userId: resolvedUserId,
                appointmentId: appointment.id,
                labResults: Array.isArray(labResults)
                    ? {
                          create: labResults.map((lab) => ({
                              testName: String(lab.testName || "").trim(),
                              resultValue: lab.resultValue ?? undefined,
                              normalRange: lab.normalRange ?? undefined,
                              unit: lab.unit ?? undefined,
                          })),
                      }
                    : undefined,
                imagingResults: Array.isArray(imagingResults)
                    ? {
                          create: imagingResults.map((img) => ({
                              imageUrls: Array.isArray(img.imageUrls) ? img.imageUrls : [],
                              resultText: img.resultText ?? undefined,
                              conclusionText: img.conclusionText ?? undefined,
                          })),
                      }
                    : undefined,
            },
            include: {
                labResults: true,
                imagingResults: true,
                appointment: {
                    select: { id: true, status: true, scheduledDate: true, timeSlot: true },
                },
            },
        });

        res.json({ status: "ok", data: record });
    } catch (e) {
        next(e);
    }
});

// GET /api/profile/medical-records?userId=1&phone=0901&includeResults=true
// List medical records
profileRouter.get("/medical-records", async (req, res, next) => {
    try {
        const userId = req.query.userId ? Number(req.query.userId) : undefined;
        const phone = req.query.phone ? String(req.query.phone).trim() : undefined;
        const includeResults = String(req.query.includeResults || "false").toLowerCase() === "true";

        const where = {};
        if (Number.isFinite(userId)) {
            where.userId = userId;
        }
        if (!Number.isFinite(userId) && phone) {
            const user = await prisma.user.findUnique({
                where: { phone },
                select: { id: true },
            });
            if (!user) {
                return res.status(404).json({ status: "error", message: "user not found" });
            }
            where.userId = user.id;
        }

        const records = await prisma.medicalRecord.findMany({
            where,
            orderBy: { visitDate: "desc" },
            include: includeResults
                ? {
                      labResults: true,
                      imagingResults: true,
                      appointment: {
                          select: { id: true, status: true, scheduledDate: true, timeSlot: true },
                      },
                  }
                : {
                      appointment: {
                          select: { id: true, status: true, scheduledDate: true, timeSlot: true },
                      },
                  },
        });

        res.json({ status: "ok", data: records });
    } catch (e) {
        next(e);
    }
});

// GET /api/profile/medical-records/:id
// Get medical record detail
profileRouter.get("/medical-records/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const record = await prisma.medicalRecord.findUnique({
            where: { id },
            include: {
                labResults: true,
                imagingResults: true,
                user: true,
                appointment: {
                    select: { id: true, status: true, scheduledDate: true, timeSlot: true },
                },
            },
        });

        if (!record) {
            return res.status(404).json({ status: "error", message: "medical record not found" });
        }

        res.json({ status: "ok", data: record });
    } catch (e) {
        next(e);
    }
});

// PATCH /api/profile/medical-records/:id
// Update medical record (basic fields and replace lab/imaging results)
profileRouter.patch("/medical-records/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const { medicalRecordName, visitDate, note, labResults, imagingResults } = req.body || {};

        const parsedVisitDate = visitDate ? parseDate(visitDate) : undefined;
        if (visitDate && parsedVisitDate === null) {
            return res.status(400).json({ status: "error", message: "visitDate is invalid" });
        }

        const data = {};
        if (isNonEmptyString(medicalRecordName)) data.medicalRecordName = medicalRecordName.trim();
        if (parsedVisitDate) data.visitDate = parsedVisitDate;
        if (note !== undefined) data.note = isNonEmptyString(note) ? note.trim() : null;

        if (Array.isArray(labResults)) {
            data.labResults = {
                deleteMany: {},
                create: labResults.map((lab) => ({
                    testName: String(lab.testName || "").trim(),
                    resultValue: lab.resultValue ?? undefined,
                    normalRange: lab.normalRange ?? undefined,
                    unit: lab.unit ?? undefined,
                })),
            };
        }

        if (Array.isArray(imagingResults)) {
            data.imagingResults = {
                deleteMany: {},
                create: imagingResults.map((img) => ({
                    imageUrls: Array.isArray(img.imageUrls) ? img.imageUrls : [],
                    resultText: img.resultText ?? undefined,
                    conclusionText: img.conclusionText ?? undefined,
                })),
            };
        }

        const updated = await prisma.medicalRecord.update({
            where: { id },
            data,
            include: {
                labResults: true,
                imagingResults: true,
                appointment: {
                    select: { id: true, status: true, scheduledDate: true, timeSlot: true },
                },
            },
        });

        res.json({ status: "ok", data: updated });
    } catch (e) {
        next(e);
    }
});

// DELETE /api/profile/medical-records/:id
profileRouter.delete("/medical-records/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        await prisma.medicalRecord.delete({ where: { id } });
        res.json({ status: "ok" });
    } catch (e) {
        next(e);
    }
});

// POST /api/profile/sync-by-phone
// Sync patient info by phone
profileRouter.post("/sync-by-phone", async (req, res, next) => {
    try {
        const {
            phone,
            fullName,
            email,
            hashPassword,
            birthDate,
            gender,
            avatarUrl,
            province,
            district,
            ward,
            addressDetail,
        } = req.body || {};

        if (!isNonEmptyString(phone)) {
            return res.status(400).json({ status: "error", message: "phone is required" });
        }

        const parsedBirthDate = parseDate(birthDate);
        if (birthDate && parsedBirthDate === null) {
            return res.status(400).json({ status: "error", message: "birthDate is invalid" });
        }

        const normalizedGender = normalizeGender(gender);
        if (gender && normalizedGender === null) {
            return res.status(400).json({
                status: "error",
                message: "gender is invalid",
                valid: VALID_GENDERS,
            });
        }

        const existing = await prisma.user.findUnique({
            where: { phone: phone.trim() },
            select: { id: true },
        });

        const resolvedHashPassword = resolveHashPassword(hashPassword);

        const data = {
            fullName: isNonEmptyString(fullName) ? fullName.trim() : undefined,
            email: email ?? undefined,
            hashPassword: isNonEmptyString(hashPassword) ? hashPassword.trim() : undefined,
            birthDate: parsedBirthDate || undefined,
            gender: normalizedGender || undefined,
            avatarUrl: avatarUrl || undefined,
            province: province || undefined,
            district: district || undefined,
            ward: ward || undefined,
            addressDetail: addressDetail || undefined,
        };

        const user = await prisma.user.upsert({
            where: { phone: phone.trim() },
            create: {
                phone: phone.trim(),
                fullName: isNonEmptyString(fullName) ? fullName.trim() : phone.trim(),
                hashPassword: resolvedHashPassword,
                ...data,
            },
            update: data,
        });

        await createNotification({
            userId: user.id,
            title: "Dong bo lich kham thanh cong",
            body: "Thong tin lich kham da duoc dong bo qua so dien thoai.",
            type: "APPOINTMENT_SYNC",
            data: { phone: phone.trim() },
        });

        res.json({ status: "ok", data: user });
    } catch (e) {
        next(e);
    }
});

module.exports = { profileRouter };
