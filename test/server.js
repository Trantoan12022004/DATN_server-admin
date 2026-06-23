require("dotenv").config();

const express = require("express");
const swaggerUi = require("swagger-ui-express");

const { prisma } = require("./src/db/prisma");
const { swaggerSpec } = require("./src/docs/swagger");
const { healthRouter } = require("./src/routes/health");
const { homeRouter } = require("./src/routes/home");
const { servicesRouter } = require("./src/routes/services");
const { profileRouter } = require("./src/routes/profile");
const { appointmentRouter } = require("./src/routes/appointment");
const { authRouter } = require("./src/routes/auth");
const { notificationsRouter } = require("./src/routes/notifications");
const { chatbotRouter } = require("./src/routes/chatbot");
const { supportRequestsRouter } = require("./src/routes/supportRequests");
const { startAppointmentReminderJob } = require("./src/utils/appointmentReminder");
const { verifyJWT } = require("./src/middleware/auth");
const { doctorRouter } = require("./src/routes/doctors");
const { medicalRecordsRouter } = require("./src/routes/medical-records");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key_change_this";

app.use(express.json({ limit: "1mb" }));

// CORS middleware - allow requests from the admin dev server (Vite) and others
app.use((req, res, next) => {
    const allowedOrigins = [
        "http://localhost:5173", // vite dev
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ];
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    } else {
        res.setHeader("Access-Control-Allow-Origin", "*");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }
    next();
});

app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
        const durationMs = Date.now() - start;
        console.log(`[${req.method}] ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`);
    });
    next();
});

// Optional JWT auth middleware - extracts user if token is present
app.use((req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.slice(7);
        const payload = verifyJWT(token, JWT_SECRET);
        if (payload) {
            req.user = payload;
        }
    }
    next();
});

app.get("/", (req, res) => {
    res.send("Node.js + Postgres + Prisma server is running by anhtonton");
});

app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

app.use("/api/health", healthRouter);
app.use("/api/home", homeRouter);
app.use("/api/services", servicesRouter);
app.use("/api/profile", profileRouter);
app.use("/api/appointments", appointmentRouter);
app.use("/api/auth", authRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/chatbot", chatbotRouter);
app.use("/api/support-requests", supportRequestsRouter);
app.use("/api/doctors", doctorRouter);
app.use("/api/medical-records", medicalRecordsRouter);
// Simple error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    const status = Number(err?.status || 500);
    const message = err?.message || "Internal Server Error";
    res.status(status).json({
        status: "error",
        message,
    });
});

const server = app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

startAppointmentReminderJob();

async function shutdown(signal) {
    try {
        console.log(`\nReceived ${signal}, shutting down...`);
        server.close(() => {
            console.log("HTTP server closed");
        });
        await prisma.$disconnect();
        process.exit(0);
    } catch (e) {
        console.error("Shutdown error:", e);
        process.exit(1);
    }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
