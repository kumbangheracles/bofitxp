"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const workout_service_1 = __importDefault(require("../services/workout.service"));
const response_1 = __importDefault(require("../utils/response"));
exports.default = {
    async createSession(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId)
                return response_1.default.unauthorized(res);
            const result = await workout_service_1.default.createSession(userId, req.body);
            return response_1.default.success(res, result, "Workout session saved");
        }
        catch (error) {
            return response_1.default.error(res, error, "Failed to save workout session");
        }
    },
    async listSessions(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId)
                return response_1.default.unauthorized(res);
            const page = Number(req.query.page ?? 1);
            const limit = Number(req.query.limit ?? 20);
            const result = await workout_service_1.default.listSessions(userId, page, limit);
            return response_1.default.pagination(res, result.sessions, { totalPages: result.totalPages, current: page, total: result.total }, "Workout history fetched");
        }
        catch (error) {
            return response_1.default.error(res, error, "Failed to fetch workout history");
        }
    },
    async getSession(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId)
                return response_1.default.unauthorized(res);
            const session = await workout_service_1.default.getSession(userId, req.params.id);
            if (!session)
                return response_1.default.error(res, new Error("Session not found"), "Session not found");
            return response_1.default.success(res, session, "Workout session fetched");
        }
        catch (error) {
            return response_1.default.error(res, error, "Failed to fetch workout session");
        }
    },
    async deleteSession(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId)
                return response_1.default.unauthorized(res);
            await workout_service_1.default.deleteSession(userId, req.params.id);
            return response_1.default.success(res, null, "Workout session deleted");
        }
        catch (error) {
            return response_1.default.error(res, error, "Failed to delete workout session");
        }
    },
    async lastPerformance(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId)
                return response_1.default.unauthorized(res);
            const result = await workout_service_1.default.getLastPerformance(userId, req.params.exerciseId);
            return response_1.default.success(res, result, "Last performance fetched");
        }
        catch (error) {
            return response_1.default.error(res, error, "Failed to fetch last performance");
        }
    },
    async progress(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId)
                return response_1.default.unauthorized(res);
            const range = req.query.range === "90d" || req.query.range === "all"
                ? req.query.range
                : "30d";
            const result = await workout_service_1.default.getProgress(userId, req.params.exerciseId, range);
            return response_1.default.success(res, result, "Exercise progress fetched");
        }
        catch (error) {
            return response_1.default.error(res, error, "Failed to fetch exercise progress");
        }
    },
};
