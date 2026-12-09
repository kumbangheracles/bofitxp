"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const aiCoach_service_1 = __importDefault(require("../services/aiCoach.service"));
exports.default = {
    async createSession(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const { title } = req.body ?? {};
            const session = await aiCoach_service_1.default.createSession(userId, title);
            return res.status(201).json({
                message: "AI coach session created",
                data: session,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
    async listSessions(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const sessions = await aiCoach_service_1.default.getSessions(userId);
            return res.status(200).json({
                message: "AI coach sessions fetched",
                data: sessions,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
    async getMessages(req, res) {
        try {
            const userId = req.user?.id;
            const { sessionId } = req.params;
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const session = await aiCoach_service_1.default.getSessionById(userId, sessionId);
            if (!session) {
                return res.status(404).json({
                    message: "Session not found",
                    data: null,
                });
            }
            return res.status(200).json({
                message: "Messages fetched",
                data: session.messages,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
    async sendMessage(req, res) {
        try {
            const userId = req.user?.id;
            const { sessionId } = req.params;
            const { content } = req.body ?? {};
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            if (!content || !content.trim()) {
                return res.status(400).json({
                    message: "Message content is required",
                    data: null,
                });
            }
            const result = await aiCoach_service_1.default.sendMessage(userId, sessionId, content.trim());
            return res.status(200).json({
                message: "Message sent to AI coach",
                data: result,
            });
        }
        catch (error) {
            const status = error.message === "Session not found" ? 404 : 400;
            return res.status(status).json({
                message: error.message,
                data: null,
            });
        }
    },
    async processReminders(req, res) {
        try {
            const result = await aiCoach_service_1.default.processMissedQuestReminders();
            return res.status(200).json({
                message: "Missed quest reminder processing complete",
                data: result,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
};
