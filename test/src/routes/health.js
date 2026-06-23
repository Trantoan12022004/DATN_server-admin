const express = require("express");

const { prisma } = require("../db/prisma");

const healthRouter = express.Router();

healthRouter.get("/", async (req, res, next) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({
            status: "ok",
            message: "Server and database are healthy",
            time: new Date().toISOString(),
        });
    } catch (e) {
        e.status = 503;
        e.message = "Database is not reachable";
        next(e);
    }
});

module.exports = { healthRouter };
