const express = require("express");

const { prisma } = require("../db/prisma");

const servicesRouter = express.Router();

const VALID_TAGS = ["MOST_BOOKED", "FEATURED", "TOP_SEARCHED", "FREE_DISCOUNT"];
const VALID_CATEGORIES = [
    "CHILDREN",
    "STD_MALE",
    "INFECTIOUS_DISEASE",
    "GENERAL_HEALTH",
    "CANCER_SCREENING",
    "PRE_MARRIAGE",
    "HEPATITIS_B",
    "OBSTETRICS",
    "HEALTH_INSURANCE",
];

function normalizeStringArray(value) {
    if (!value) return [];
    if (Array.isArray(value))
        return value
            .flatMap((v) => String(v).split(","))
            .map((v) => v.trim())
            .filter(Boolean);
    return String(value)
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
}

function parsePagination(query) {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 10);

    if (!Number.isFinite(page) || page < 1) {
        return { error: "page must be a positive number" };
    }

    if (!Number.isFinite(limit) || limit < 1) {
        return { error: "limit must be a positive number" };
    }

    return { page, limit };
}

// GET /api/services/search?q=ten-dich-vu&page=1&limit=10
// - q: tim kiem theo ten dich vu, tag, category, mo ta, hang muc
// - page/limit: phan trang
// Luon tra ve items
servicesRouter.get("/search", async (req, res, next) => {
    try {
        const q = req.query.q ? String(req.query.q).trim() : "";
        if (!q) {
            return res.status(400).json({ status: "error", message: "q is required" });
        }

        const pagination = parsePagination(req.query);
        if (pagination.error) {
            return res.status(400).json({ status: "error", message: pagination.error });
        }

        const { page, limit } = pagination;
        const tokens = q
            .split(/\s+|,/)
            .map((t) => t.trim())
            .filter(Boolean);
        const upperTokens = tokens.map((t) => t.toUpperCase());
        const matchedTags = upperTokens.filter((t) => VALID_TAGS.includes(t));
        const matchedCategories = upperTokens.filter((t) => VALID_CATEGORIES.includes(t));

        const orFilters = [
            {
                serviceName: {
                    contains: q,
                    mode: "insensitive",
                },
            },
        ];

        orFilters.push({
            description: {
                contains: q,
                mode: "insensitive",
            },
        });

        orFilters.push({
            items: {
                some: {
                    name: {
                        contains: q,
                        mode: "insensitive",
                    },
                },
            },
        });

        if (matchedTags.length > 0) {
            orFilters.push({ tags: { hasSome: matchedTags } });
        }

        if (matchedCategories.length > 0) {
            orFilters.push({ category: { in: matchedCategories } });
        }

        const where = { OR: orFilters };

        const [total, services] = await Promise.all([
            prisma.service.count({ where }),
            prisma.service.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * limit,
                take: limit,
                include: { items: { orderBy: { order: "asc" } } },
            }),
        ]);

        res.json({
            status: "ok",
            data: services,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (e) {
        next(e);
    }
});

// GET /api/services?tag=FEATURED&category=GENERAL_HEALTH
// - tag: có thể truyền 1 tag, nhiều tag (tag=FEATURED&tag=MOST_BOOKED) hoặc tag=FEATURED,MOST_BOOKED
// - category: 1 category
// - includeItems=true|false (mặc định false)
servicesRouter.get("/", async (req, res, next) => {
    try {
        const tags = normalizeStringArray(req.query.tag);
        const category = req.query.category ? String(req.query.category).trim() : undefined;
        const includeItems = String(req.query.includeItems || "false").toLowerCase() === "true";

        const invalidTags = tags.filter((t) => !VALID_TAGS.includes(t));
        if (invalidTags.length > 0) {
            return res.status(400).json({
                status: "error",
                message: `Invalid tag(s): ${invalidTags.join(", ")}`,
                valid: VALID_TAGS,
            });
        }

        if (category && !VALID_CATEGORIES.includes(category)) {
            return res.status(400).json({
                status: "error",
                message: `Invalid category: ${category}`,
                valid: VALID_CATEGORIES,
            });
        }

        const where = {};
        if (category) {
            where.category = category;
        }
        if (tags.length === 1) {
            where.tags = { has: tags[0] };
        } else if (tags.length > 1) {
            where.tags = { hasSome: tags };
        }

        const services = await prisma.service.findMany({
            where,
            orderBy: { createdAt: "desc" },
            include: includeItems ? { items: { orderBy: { order: "asc" } } } : undefined,
        });

        res.json({ status: "ok", data: services });
    } catch (e) {
        next(e);
    }
});

// GET /api/services/:id
// Trả về đầy đủ thông tin 1 service theo id (kèm items)
servicesRouter.get("/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isFinite(id)) {
            return res.status(400).json({ status: "error", message: "id must be a number" });
        }

        const service = await prisma.service.findUnique({
            where: { id },
            include: {
                items: {
                    orderBy: { order: "asc" },
                },
            },
        });

        if (!service) {
            return res.status(404).json({ status: "error", message: "service not found" });
        }

        res.json({ status: "ok", data: service });
    } catch (e) {
        next(e);
    }
});

module.exports = { servicesRouter, VALID_TAGS, VALID_CATEGORIES };
