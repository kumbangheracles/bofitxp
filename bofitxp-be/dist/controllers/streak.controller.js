"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const streak_service_1 = __importDefault(require("../services/streak.service"));
const response_1 = __importDefault(require("../utils/response"));
exports.default = {
    async getStatus(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId)
                return response_1.default.unauthorized(res);
            const status = await streak_service_1.default.getStatus(userId);
            return response_1.default.success(res, status, "Streak status fetched");
        }
        catch (error) {
            return response_1.default.error(res, error, "Failed to fetch streak status");
        }
    },
};
