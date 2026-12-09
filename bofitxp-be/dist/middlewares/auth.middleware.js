"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jwt_1 = require("../utils/jwt");
const prisma_1 = __importDefault(require("../utils/prisma"));
exports.default = async (req, res, next) => {
    try {
        const authorization = req.headers?.authorization;
        if (!authorization) {
            return res.status(403).json({ message: "unauthorized", data: null });
        }
        const [prefix, token] = authorization.split(" ");
        if (!(prefix === "Bearer" && token)) {
            return res.status(403).json({ message: "unauthorized", data: null });
        }
        const user = (0, jwt_1.getUserData)(token);
        console.log("AUTH user:", user?.id, "sessionId:", user?.sessionId);
        if (!user || !user.sessionId) {
            return res.status(401).json({ message: "Invalid token", data: null });
        }
        const session = await prisma_1.default.userSession.findFirst({
            where: {
                id: user.sessionId,
                userId: user.id,
                isRevoked: false,
                expiresAt: { gt: new Date() },
            },
        });
        console.log("AUTH session:", session);
        if (!session) {
            return res.status(401).json({
                message: "Session expired or revoked",
                data: null,
            });
        }
        req.user = user;
        next();
    }
    catch (error) {
        console.error("AUTH error:", error); // jangan telan error diam-diam
        return res.status(401).json({ message: "Unauthorized", data: null });
    }
};
