const crypto = require("crypto");
const express = require("express");
const { prisma } = require("../db/prisma");
const { generateJWT, verifyJWT } = require("../middleware/auth");
const {
    sendOtpViaZalo,
    maskPhone,
    OTP_EXPIRES_SECONDS,
    ZALO_OTP_MODE,
} = require("../utils/zaloOtpService");

const authRouter = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key_change_this";
const OTP_RESEND_COOLDOWN_SECONDS = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60);
const OTP_MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS || 5);
const VERIFY_TOKEN_TTL_SECONDS = Number(process.env.VERIFY_TOKEN_TTL_SECONDS || 900);

const VALID_GENDERS = ["MALE", "FEMALE", "OTHER", "UNKNOWN"];

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function hashPassword(value) {
    return crypto.createHash("sha256").update(value).digest("hex");
}

function hashOtp(code) {
    return crypto.createHash("sha256").update(code).digest("hex");
}

function generateOtpCode() {
    return String(crypto.randomInt(100000, 1000000));
}

function normalizePhone(rawPhone) {
    let phone = String(rawPhone || "").trim().replace(/\s/g, "");
    if (phone.startsWith("+84")) {
        phone = `0${phone.slice(3)}`;
    } else if (phone.startsWith("84") && phone.length === 11) {
        phone = `0${phone.slice(2)}`;
    }
    return phone;
}

function isValidVietnamPhone(phone) {
    return /^0\d{9}$/.test(phone);
}

function normalizePurpose(value) {
    const purpose = String(value || "").trim().toUpperCase();
    if (purpose === "REGISTER" || purpose === "FORGOT_PASSWORD") {
        return purpose;
    }
    return null;
}

function normalizeGender(value) {
    if (!value) return null;
    const normalized = String(value).trim().toUpperCase();
    return VALID_GENDERS.includes(normalized) ? normalized : null;
}

function parseDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function validatePassword(password) {
    if (!isNonEmptyString(password)) {
        return "Mật khẩu là bắt buộc";
    }

    const trimmed = password.trim();
    if (trimmed.length < 6) {
        return "Mật khẩu phải có ít nhất 6 ký tự";
    }
    if (!/[a-zA-Z]/.test(trimmed)) {
        return "Mật khẩu phải có ít nhất một chữ cái";
    }
    if (!/\d/.test(trimmed)) {
        return "Mật khẩu phải có ít nhất một số";
    }
    if (!/^[a-zA-Z0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]*$/.test(trimmed)) {
        return "Mật khẩu không được chứa ký tự tiếng Việt có dấu";
    }

    return null;
}

async function findActiveOtpSession(phone, purpose) {
    return prisma.otpSession.findFirst({
        where: {
            phone,
            purpose,
            expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
    });
}

async function findVerifiedSession(verifyToken) {
    if (!isNonEmptyString(verifyToken)) return null;

    return prisma.otpSession.findFirst({
        where: {
            verifyToken: verifyToken.trim(),
            verified: true,
            verifyExpiresAt: { gt: new Date() },
        },
    });
}

// POST /api/auth/send-otp
// Body: { phone, purpose: "REGISTER" | "FORGOT_PASSWORD" }
authRouter.post("/send-otp", async (req, res, next) => {
    try {
        const phone = normalizePhone(req.body?.phone);
        const purpose = normalizePurpose(req.body?.purpose);

        if (!isValidVietnamPhone(phone)) {
            return res.status(400).json({
                status: "error",
                message: "Số điện thoại không hợp lệ. Vui lòng nhập 10 số bắt đầu bằng 0.",
            });
        }

        if (!purpose) {
            return res.status(400).json({
                status: "error",
                message: 'purpose phải là "REGISTER" hoặc "FORGOT_PASSWORD"',
            });
        }

        const existingUser = await prisma.user.findUnique({
            where: { phone },
            select: { id: true },
        });

        if (purpose === "REGISTER" && existingUser) {
            return res.status(409).json({
                status: "error",
                message: "Số điện thoại đã được đăng ký",
            });
        }

        if (purpose === "FORGOT_PASSWORD" && !existingUser) {
            return res.status(404).json({
                status: "error",
                message: "Số điện thoại chưa được đăng ký",
            });
        }

        const latestSession = await findActiveOtpSession(phone, purpose);
        if (latestSession) {
            const secondsSinceCreated = Math.floor(
                (Date.now() - latestSession.createdAt.getTime()) / 1000
            );
            if (secondsSinceCreated < OTP_RESEND_COOLDOWN_SECONDS) {
                const retryAfter = OTP_RESEND_COOLDOWN_SECONDS - secondsSinceCreated;
                return res.status(429).json({
                    status: "error",
                    message: `Vui lòng đợi ${retryAfter}s trước khi gửi lại mã`,
                    retryAfter,
                });
            }
        }

        const otp = generateOtpCode();
        const expiresAt = new Date(Date.now() + OTP_EXPIRES_SECONDS * 1000);

        await prisma.otpSession.create({
            data: {
                phone,
                purpose,
                codeHash: hashOtp(otp),
                expiresAt,
            },
        });

        const zaloResult = await sendOtpViaZalo({ phone, otp, purpose });

        const response = {
            status: "ok",
            message: "Mã xác nhận đã được gửi qua Zalo",
            data: {
                phone: maskPhone(phone),
                purpose,
                expiresIn: OTP_EXPIRES_SECONDS,
                channel: zaloResult.channel,
                mode: ZALO_OTP_MODE,
            },
        };

        if (zaloResult.demo) {
            response.data.demoOtp = zaloResult.otp;
            response.data.demoHint = zaloResult.hint;
        }

        res.json(response);
    } catch (e) {
        next(e);
    }
});

// POST /api/auth/verify-otp
// Body: { phone, otp, purpose }
authRouter.post("/verify-otp", async (req, res, next) => {
    try {
        const phone = normalizePhone(req.body?.phone);
        const otp = String(req.body?.otp || "").trim();
        const purpose = normalizePurpose(req.body?.purpose);

        if (!isValidVietnamPhone(phone) || !/^\d{6}$/.test(otp) || !purpose) {
            return res.status(400).json({
                status: "error",
                message: "phone, otp (6 số) và purpose là bắt buộc",
            });
        }

        const session = await findActiveOtpSession(phone, purpose);
        if (!session) {
            return res.status(400).json({
                status: "error",
                message: "Mã OTP đã hết hạn hoặc chưa được gửi",
            });
        }

        if (session.attemptCount >= OTP_MAX_ATTEMPTS) {
            return res.status(429).json({
                status: "error",
                message: "Bạn đã nhập sai quá số lần cho phép. Vui lòng gửi lại mã mới.",
            });
        }

        if (session.codeHash !== hashOtp(otp)) {
            await prisma.otpSession.update({
                where: { id: session.id },
                data: { attemptCount: { increment: 1 } },
            });

            return res.status(400).json({
                status: "error",
                message: "Mã OTP không đúng",
            });
        }

        const verifyToken = crypto.randomUUID();
        const verifyExpiresAt = new Date(Date.now() + VERIFY_TOKEN_TTL_SECONDS * 1000);

        await prisma.otpSession.update({
            where: { id: session.id },
            data: {
                verified: true,
                verifyToken,
                verifyExpiresAt,
            },
        });

        res.json({
            status: "ok",
            message: "Xác nhận OTP thành công",
            data: {
                phone: maskPhone(phone),
                purpose,
                verifyToken,
                verifyExpiresIn: VERIFY_TOKEN_TTL_SECONDS,
            },
        });
    } catch (e) {
        next(e);
    }
});

// POST /api/auth/register/set-password
// Body: { phone, password, verifyToken }
authRouter.post("/register/set-password", async (req, res, next) => {
    try {
        const phone = normalizePhone(req.body?.phone);
        const password = req.body?.password;
        const verifyToken = req.body?.verifyToken;

        if (!isValidVietnamPhone(phone) || !isNonEmptyString(verifyToken)) {
            return res.status(400).json({
                status: "error",
                message: "phone và verifyToken là bắt buộc",
            });
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            return res.status(400).json({ status: "error", message: passwordError });
        }

        const session = await findVerifiedSession(verifyToken);
        if (!session || session.phone !== phone || session.purpose !== "REGISTER") {
            return res.status(400).json({
                status: "error",
                message: "Phiên xác thực không hợp lệ hoặc đã hết hạn",
            });
        }

        const existingUser = await prisma.user.findUnique({
            where: { phone },
            select: { id: true },
        });

        if (existingUser) {
            return res.status(409).json({
                status: "error",
                message: "Số điện thoại đã được đăng ký",
            });
        }

        const user = await prisma.user.create({
            data: {
                phone,
                fullName: "Chưa cập nhật",
                hashPassword: hashPassword(password.trim()),
                role: "USER",
            },
        });

        await prisma.otpSession.update({
            where: { id: session.id },
            data: { verifyExpiresAt: new Date() },
        });

        const { hashPassword: storedHash, ...safeUser } = user;
        const token = generateJWT(user, JWT_SECRET);

        res.json({
            status: "ok",
            message: "Thiết lập mật khẩu thành công",
            data: {
                user: safeUser,
                token,
            },
        });
    } catch (e) {
        next(e);
    }
});

// POST /api/auth/forgot-password/set-password
// Body: { phone, password, verifyToken }
authRouter.post("/forgot-password/set-password", async (req, res, next) => {
    try {
        const phone = normalizePhone(req.body?.phone);
        const password = req.body?.password;
        const verifyToken = req.body?.verifyToken;

        if (!isValidVietnamPhone(phone) || !isNonEmptyString(verifyToken)) {
            return res.status(400).json({
                status: "error",
                message: "phone và verifyToken là bắt buộc",
            });
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            return res.status(400).json({ status: "error", message: passwordError });
        }

        const session = await findVerifiedSession(verifyToken);
        if (!session || session.phone !== phone || session.purpose !== "FORGOT_PASSWORD") {
            return res.status(400).json({
                status: "error",
                message: "Phiên xác thực không hợp lệ hoặc đã hết hạn",
            });
        }

        const user = await prisma.user.findUnique({ where: { phone } });
        if (!user) {
            return res.status(404).json({
                status: "error",
                message: "Không tìm thấy tài khoản",
            });
        }

        const updatedUser = await prisma.user.update({
            where: { id: user.id },
            data: { hashPassword: hashPassword(password.trim()) },
        });

        await prisma.otpSession.update({
            where: { id: session.id },
            data: { verifyExpiresAt: new Date() },
        });

        const { hashPassword: storedHash, ...safeUser } = updatedUser;

        res.json({
            status: "ok",
            message: "Đặt lại mật khẩu thành công",
            data: { user: safeUser },
        });
    } catch (e) {
        next(e);
    }
});

// POST /api/auth/register/profile
// Body: { fullName, gender, birthDate, province, referralCode? }
// Header: Authorization: Bearer <token>
authRouter.post("/register/profile", async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                status: "error",
                message: "Cần đăng nhập để cập nhật thông tin cá nhân",
            });
        }

        const token = authHeader.slice(7);
        const payload = verifyJWT(token, JWT_SECRET);
        if (!payload) {
            return res.status(401).json({
                status: "error",
                message: "Token không hợp lệ hoặc đã hết hạn",
            });
        }

        const { fullName, gender, birthDate, province, referralCode } = req.body || {};

        if (!isNonEmptyString(fullName)) {
            return res.status(400).json({
                status: "error",
                message: "Họ và tên là bắt buộc",
            });
        }

        const normalizedGender = normalizeGender(gender);
        if (gender && !normalizedGender) {
            return res.status(400).json({
                status: "error",
                message: "Giới tính không hợp lệ",
                valid: VALID_GENDERS.filter((g) => g !== "UNKNOWN"),
            });
        }

        const parsedBirthDate = parseDate(birthDate);
        if (birthDate && !parsedBirthDate) {
            return res.status(400).json({
                status: "error",
                message: "Ngày sinh không hợp lệ",
            });
        }

        if (!parsedBirthDate) {
            return res.status(400).json({
                status: "error",
                message: "Ngày sinh là bắt buộc",
            });
        }

        if (!isNonEmptyString(province)) {
            return res.status(400).json({
                status: "error",
                message: "Tỉnh/Thành phố là bắt buộc",
            });
        }

        const user = await prisma.user.update({
            where: { id: payload.id },
            data: {
                fullName: fullName.trim(),
                gender: normalizedGender || "UNKNOWN",
                birthDate: parsedBirthDate,
                province: province.trim(),
                referralCode: isNonEmptyString(referralCode) ? referralCode.trim() : undefined,
            },
        });

        const { hashPassword: storedHash, ...safeUser } = user;

        res.json({
            status: "ok",
            message: "Cập nhật thông tin cá nhân thành công",
            data: { user: safeUser },
        });
    } catch (e) {
        next(e);
    }
});

// POST /api/auth/login
// Body: { phone, password } or { phone, hashPassword }
authRouter.post("/login", async (req, res, next) => {
    try {
        const { phone, password, hashPassword: clientHash } = req.body || {};

        if (
            !isNonEmptyString(phone) ||
            (!isNonEmptyString(password) && !isNonEmptyString(clientHash))
        ) {
            return res.status(400).json({
                status: "error",
                message: "phone and password (or hashPassword) are required",
            });
        }

        const normalizedPhone = normalizePhone(phone);
        const user = await prisma.user.findUnique({
            where: { phone: normalizedPhone },
        });

        if (!user) {
            return res.status(401).json({ status: "error", message: "invalid credentials" });
        }

        const expectedHash = isNonEmptyString(password)
            ? hashPassword(password.trim())
            : clientHash.trim();

        if (user.hashPassword !== expectedHash) {
            return res.status(401).json({ status: "error", message: "invalid credentials" });
        }

        const confirmedAppointments = await prisma.appointment.count({
            where: {
                userId: user.id,
                status: "CONFIRMED",
            },
        });

        const { hashPassword: storedHash, ...safeUser } = user;
        const token = generateJWT(user, JWT_SECRET);

        res.json({
            status: "ok",
            data: {
                user: safeUser,
                token,
                confirmedAppointments,
            },
        });
    } catch (e) {
        next(e);
    }
});

module.exports = { authRouter };
