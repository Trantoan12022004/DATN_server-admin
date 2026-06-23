const crypto = require("crypto");

// JWT helper functions
function generateJWT(user, secret) {
    const header = {
        alg: "HS256",
        typ: "JWT",
    };

    const payload = {
        id: user.id,
        phone: user.phone,
        role: user.role,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60, // 7 days
    };

    const headerEncoded = Buffer.from(JSON.stringify(header)).toString("base64url");
    const payloadEncoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = crypto
        .createHmac("sha256", secret)
        .update(`${headerEncoded}.${payloadEncoded}`)
        .digest("base64url");

    return `${headerEncoded}.${payloadEncoded}.${signature}`;
}

function verifyJWT(token, secret) {
    try {
        const parts = token.split(".");
        if (parts.length !== 3) return null;

        const [headerEncoded, payloadEncoded, signatureProvided] = parts;
        const signature = crypto
            .createHmac("sha256", secret)
            .update(`${headerEncoded}.${payloadEncoded}`)
            .digest("base64url");

        if (signature !== signatureProvided) return null;

        const payload = JSON.parse(Buffer.from(payloadEncoded, "base64url").toString());
        if (payload.exp < Math.floor(Date.now() / 1000)) return null;

        return payload;
    } catch (error) {
        return null;
    }
}

// Authentication middleware
function authMiddleware(secret) {
    return (req, res, next) => {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({ status: "error", message: "Không tìm thấy token" });
        }

        const token = authHeader.slice(7);
        const payload = verifyJWT(token, secret);
        if (!payload) {
            return res
                .status(401)
                .json({ status: "error", message: "Token không hợp lệ hoặc đã hết hạn" });
        }

        req.user = payload;
        next();
    };
}

// Role-based access control middleware
function requireRole(allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ status: "error", message: "Không được xác thực" });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                status: "error",
                message: `Không có quyền truy cập. Yêu cầu: ${allowedRoles.join(", ")}`,
            });
        }

        next();
    };
}

module.exports = {
    generateJWT,
    verifyJWT,
    authMiddleware,
    requireRole,
};
