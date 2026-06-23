const express = require("express");
const { prisma } = require("../db/prisma");

const chatbotRouter = express.Router();

const DEFAULT_HISTORY_LIMIT = 10;
const DEFAULT_PROVIDER = "openai";
const DEFAULT_GEMINI_MODEL = "gemini-1.5-flash";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function toNumber(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function resolveHistoryLimit(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return DEFAULT_HISTORY_LIMIT;
    return Math.max(1, Math.min(parsed, 50));
}

function resolvePage(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return DEFAULT_PAGE;
    return Math.max(1, Math.floor(parsed));
}

function resolvePageSize(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return DEFAULT_PAGE_SIZE;
    return Math.max(1, Math.min(Math.floor(parsed), 50));
}

function mapRoleToGemini(role) {
    if (role === "ASSISTANT") return "model";
    return "user";
}

function mapRoleToOpenAI(role) {
    if (role === "ASSISTANT") return "assistant";
    if (role === "SYSTEM") return "system";
    return "user";
}

function trimTitle(value) {
    if (!isNonEmptyString(value)) return "Cuoc tro chuyen";
    const normalized = value.trim().replace(/\s+/g, " ");
    return normalized.length > 60 ? `${normalized.slice(0, 57)}...` : normalized;
}

async function ensureUser(userId) {
    return prisma.user.findUnique({ where: { id: userId } });
}

async function callGemini(messages, systemPrompt) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!isNonEmptyString(apiKey)) {
        const error = new Error("GEMINI_API_KEY is missing");
        error.status = 500;
        throw error;
    }

    const model = isNonEmptyString(process.env.GEMINI_MODEL)
        ? process.env.GEMINI_MODEL.trim()
        : DEFAULT_GEMINI_MODEL;

    const contents = messages.map((item) => ({
        role: mapRoleToGemini(item.role),
        parts: [{ text: item.content }],
    }));

    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                systemInstruction: systemPrompt
                    ? { role: "system", parts: [{ text: systemPrompt }] }
                    : undefined,
                contents,
                generationConfig: { temperature: 0.6 },
            }),
        },
    );

    if (!response.ok) {
        const detail = await response.text();
        const error = new Error(`Gemini error: ${detail}`);
        error.status = response.status || 502;
        throw error;
    }

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!isNonEmptyString(reply)) {
        const error = new Error("Gemini did not return content");
        error.status = 502;
        throw error;
    }

    return reply.trim();
}

async function callOpenAI(messages) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!isNonEmptyString(apiKey)) {
        const error = new Error("OPENAI_API_KEY is missing");
        error.status = 500;
        throw error;
    }

    const model = isNonEmptyString(process.env.OPENAI_MODEL)
        ? process.env.OPENAI_MODEL.trim()
        : DEFAULT_OPENAI_MODEL;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey.trim()}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model,
            messages,
            temperature: 0.6,
        }),
    });

    if (!response.ok) {
        const detail = await response.text();
        const error = new Error(`OpenAI error: ${detail}`);
        error.status = response.status || 502;
        throw error;
    }

    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (!isNonEmptyString(reply)) {
        const error = new Error("OpenAI did not return content");
        error.status = 502;
        throw error;
    }

    return reply.trim();
}

// POST /api/chatbot/threads
// Body: { userId, title }
chatbotRouter.post("/threads", async (req, res, next) => {
    try {
        const { userId, title } = req.body || {};
        const resolvedUserId = toNumber(userId);

        if (!Number.isFinite(resolvedUserId)) {
            return res.status(400).json({ status: "error", message: "userId is required" });
        }

        const user = await ensureUser(resolvedUserId);
        if (!user) {
            return res.status(404).json({ status: "error", message: "user not found" });
        }

        const thread = await prisma.chatThread.create({
            data: {
                userId: resolvedUserId,
                title: trimTitle(title),
            },
        });

        res.json({ status: "ok", data: thread });
    } catch (e) {
        next(e);
    }
});

// GET /api/chatbot/threads?userId=1&limit=20
chatbotRouter.get("/threads", async (req, res, next) => {
    try {
        const userId = toNumber(req.query.userId);
        if (!Number.isFinite(userId)) {
            return res.status(400).json({ status: "error", message: "userId is required" });
        }

        const limit = resolveHistoryLimit(req.query.limit);

        const threads = await prisma.chatThread.findMany({
            where: { userId },
            orderBy: { updatedAt: "desc" },
            take: limit,
        });

        res.json({ status: "ok", data: threads });
    } catch (e) {
        next(e);
    }
});

// DELETE /api/chatbot/threads/:id?userId=1
chatbotRouter.delete("/threads/:id", async (req, res, next) => {
    try {
        const threadId = toNumber(req.params.id);
        const userId = toNumber(req.query.userId);
        if (!Number.isFinite(threadId) || !Number.isFinite(userId)) {
            return res
                .status(400)
                .json({ status: "error", message: "threadId and userId are required" });
        }

        const thread = await prisma.chatThread.findUnique({
            where: { id: threadId },
            select: { id: true, userId: true },
        });
        if (!thread || thread.userId !== userId) {
            return res.status(404).json({ status: "error", message: "thread not found" });
        }

        await prisma.chatThread.delete({ where: { id: threadId } });
        res.json({ status: "ok", data: { deleted: true } });
    } catch (e) {
        next(e);
    }
});

// GET /api/chatbot/threads/:id/messages?userId=1&page=1&pageSize=20
chatbotRouter.get("/threads/:id/messages", async (req, res, next) => {
    try {
        const threadId = toNumber(req.params.id);
        const userId = toNumber(req.query.userId);
        if (!Number.isFinite(threadId) || !Number.isFinite(userId)) {
            return res
                .status(400)
                .json({ status: "error", message: "threadId and userId are required" });
        }

        const thread = await prisma.chatThread.findUnique({
            where: { id: threadId },
            select: { id: true, userId: true },
        });
        if (!thread || thread.userId !== userId) {
            return res.status(404).json({ status: "error", message: "thread not found" });
        }

        const page = resolvePage(req.query.page);
        const pageSize = resolvePageSize(req.query.pageSize);
        const skip = (page - 1) * pageSize;

        const [messages, total] = await Promise.all([
            prisma.chatMessage.findMany({
                where: { threadId },
                orderBy: { createdAt: "desc" },
                skip,
                take: pageSize,
            }),
            prisma.chatMessage.count({ where: { threadId } }),
        ]);

        res.json({
            status: "ok",
            data: messages.reverse(),
            paging: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        });
    } catch (e) {
        next(e);
    }
});

// POST /api/chatbot/messages
// Body: { userId, threadId?, message }
chatbotRouter.post("/messages", async (req, res, next) => {
    try {
        const { userId, threadId, message } = req.body || {};
        const resolvedUserId = toNumber(userId);
        const resolvedThreadId = toNumber(threadId);

        if (!Number.isFinite(resolvedUserId) || !isNonEmptyString(message)) {
            return res.status(400).json({
                status: "error",
                message: "userId and message are required",
            });
        }

        const user = await ensureUser(resolvedUserId);
        if (!user) {
            return res.status(404).json({ status: "error", message: "user not found" });
        }

        let thread = null;
        if (Number.isFinite(resolvedThreadId)) {
            thread = await prisma.chatThread.findUnique({
                where: { id: resolvedThreadId },
            });
            if (!thread || thread.userId !== resolvedUserId) {
                return res.status(404).json({ status: "error", message: "thread not found" });
            }
        } else {
            thread = await prisma.chatThread.create({
                data: {
                    userId: resolvedUserId,
                    title: trimTitle(message),
                },
            });
        }

        const userMessage = await prisma.chatMessage.create({
            data: {
                threadId: thread.id,
                role: "USER",
                content: message.trim(),
            },
        });

        const historyLimit = resolveHistoryLimit(req.body?.historyLimit);
        const recentMessages = await prisma.chatMessage.findMany({
            where: { threadId: thread.id },
            orderBy: { createdAt: "desc" },
            take: historyLimit,
        });

        const systemPrompt = isNonEmptyString(process.env.CHATBOT_SYSTEM_PROMPT)
            ? process.env.CHATBOT_SYSTEM_PROMPT.trim()
            : null;

        const ordered = [...recentMessages].reverse();
        const provider = isNonEmptyString(process.env.CHATBOT_PROVIDER)
            ? process.env.CHATBOT_PROVIDER.trim().toLowerCase()
            : DEFAULT_PROVIDER;

        let assistantReply = "";
        if (provider === "gemini") {
            const messages = ordered.map((item) => ({
                role: item.role,
                content: item.content,
            }));
            assistantReply = await callGemini(messages, systemPrompt);
        } else if (provider === "openai") {
            const messages = [
                ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
                ...ordered.map((item) => ({
                    role: mapRoleToOpenAI(item.role),
                    content: item.content,
                })),
            ];
            assistantReply = await callOpenAI(messages);
        } else {
            return res.status(400).json({
                status: "error",
                message: "CHATBOT_PROVIDER must be 'openai' or 'gemini'",
            });
        }
        const assistantMessage = await prisma.chatMessage.create({
            data: {
                threadId: thread.id,
                role: "ASSISTANT",
                content: assistantReply,
            },
        });

        await prisma.chatThread.update({
            where: { id: thread.id },
            data: { updatedAt: new Date() },
        });

        res.json({
            status: "ok",
            data: {
                thread,
                userMessage,
                assistantMessage,
            },
        });
    } catch (e) {
        next(e);
    }
});

module.exports = { chatbotRouter };
