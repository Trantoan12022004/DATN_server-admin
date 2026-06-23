/**
 * Gửi OTP qua Zalo.
 *
 * Demo (mặc định): in OTP ra console + trả về trong response API.
 * Production: dùng Zalo Notification Service (ZNS) với template đã duyệt.
 *
 * Cấu hình .env cho ZNS:
 *   ZALO_OTP_MODE=zns
 *   ZALO_APP_ID=...
 *   ZALO_APP_SECRET=...
 *   ZALO_ACCESS_TOKEN=...          (OAuth token OA, refresh định kỳ)
 *   ZALO_OTP_TEMPLATE_ID=...         (template ZNS chứa biến {{otp}})
 */

const ZALO_OTP_MODE = (process.env.ZALO_OTP_MODE || "demo").toLowerCase();
const OTP_EXPIRES_SECONDS = Number(process.env.OTP_EXPIRES_SECONDS || 180);

function maskPhone(phone) {
    if (!phone || phone.length < 4) return phone;
    const visibleStart = phone.slice(0, 3);
    const visibleEnd = phone.slice(-3);
    const maskedMiddle = "x".repeat(Math.max(phone.length - 6, 3));
    return `${visibleStart}${maskedMiddle}${visibleEnd}`;
}

async function getZaloAccessToken() {
    const cached = process.env.ZALO_ACCESS_TOKEN;
    if (cached) return cached;

    const appId = process.env.ZALO_APP_ID;
    const appSecret = process.env.ZALO_APP_SECRET;
    if (!appId || !appSecret) {
        throw new Error("Thiếu ZALO_APP_ID hoặc ZALO_APP_SECRET");
    }

    const params = new URLSearchParams({
        app_id: appId,
        app_secret: appSecret,
        grant_type: "client_credentials",
    });

    const response = await fetch(`https://oauth.zaloapp.com/v4/oa/access_token?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    const data = await response.json();
    if (!response.ok || !data.access_token) {
        throw new Error(data.message || data.error_name || "Không lấy được Zalo access token");
    }

    return data.access_token;
}

async function sendOtpViaZns(phone, otp, purpose) {
    const templateId = process.env.ZALO_OTP_TEMPLATE_ID;
    if (!templateId) {
        throw new Error("Thiếu ZALO_OTP_TEMPLATE_ID");
    }

    const accessToken = await getZaloAccessToken();
    const zaloPhone = phone.startsWith("0") ? `84${phone.slice(1)}` : phone;

    const body = {
        phone: zaloPhone,
        template_id: templateId,
        template_data: {
            otp,
            purpose: purpose === "REGISTER" ? "dang ky" : "quen mat khau",
        },
        tracking_id: `${purpose}_${phone}_${Date.now()}`,
    };

    const response = await fetch("https://business.openapi.zalo.me/message/template", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            access_token: accessToken,
        },
        body: JSON.stringify(body),
    });

    const data = await response.json();
    if (data.error !== 0) {
        throw new Error(data.message || `ZNS error ${data.error}`);
    }

    return { channel: "zalo_zns", messageId: data.data?.msg_id };
}

async function sendOtpViaDemo(phone, otp, purpose) {
    const label = purpose === "REGISTER" ? "Đăng ký" : "Quên mật khẩu";
    console.log("\n========== ZALO OTP DEMO ==========");
    console.log(`Mục đích : ${label}`);
    console.log(`SĐT      : ${phone} (hiển thị app: ${maskPhone(phone)})`);
    console.log(`Mã OTP   : ${otp}`);
    console.log(`Hết hạn  : ${OTP_EXPIRES_SECONDS}s`);
    console.log("===================================\n");

    return {
        channel: "zalo_demo",
        demo: true,
        otp,
        hint: "OTP được in ra console server. Bật ZALO_OTP_MODE=zns để gửi Zalo thật.",
    };
}

async function sendOtpViaZalo({ phone, otp, purpose }) {
    if (ZALO_OTP_MODE === "zns") {
        return sendOtpViaZns(phone, otp, purpose);
    }
    return sendOtpViaDemo(phone, otp, purpose);
}

module.exports = {
    sendOtpViaZalo,
    maskPhone,
    OTP_EXPIRES_SECONDS,
    ZALO_OTP_MODE,
};
