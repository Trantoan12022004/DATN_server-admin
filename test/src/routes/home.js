const express = require("express");
const { prisma } = require("../db/prisma");

const homeRouter = express.Router();

// GET /api/home/banners  -> trả về danh sách banner
homeRouter.get("/banners", async (req, res, next) => {
  try {
    const banners = await prisma.banner.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        imageUrl: true,
        targetUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    res.json({ status: "ok", data: banners });
  } catch (e) {
    next(e);
  }
});

module.exports = { homeRouter };