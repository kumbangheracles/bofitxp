"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiCoachService = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
const groq_1 = require("../utils/groq");
const pino_1 = __importDefault(require("../utils/pino"));
const streak_service_1 = __importDefault(require("./streak.service"));
class AiCoachService {
    buildCoachContext({ user, recentMessages, activeQuests, }) {
        const questSummary = activeQuests.length > 0
            ? activeQuests.map((quest) => quest.quest.title).join("; ")
            : "Belum ada quest aktif";
        const recentChat = recentMessages.length
            ? recentMessages
                .map((message) => `${message.sender === "user" ? "User" : "AI"}: ${message.content}`)
                .join("\n")
            : "Belum ada riwayat chat.";
        return [
            "=== AI COACH CONTEXT ===",
            `User: ${user.fullName}`,
            `Level: ${user.level ?? 0}`,
            `Streak: ${user.streak ?? 0}`,
            `Target: ${user.target_final ?? "not set"}`,
            `BMI: ${user.body_mass_index ?? "not set"}`,
            `Quest aktif: ${questSummary}`,
            "",
            "Riwayat chat:",
            recentChat,
        ].join("\n");
    }
    buildMissedQuestMessage({ userName, questTitle, missedHours, }) {
        return `Halo ${userName}, aku melihat quest "${questTitle}" belum kamu selesaikan sejak ${missedHours} jam yang lalu. Kamu masih punya momentum, jadi mari fokus satu langkah kecil dan kembali ke rutinitas hari ini. Ini reminder motivasi supaya kamu tetap konsisten.`;
    }
    async createSession(userId, title) {
        return prisma_1.default.aiCoachSession.create({
            data: {
                userId,
                title: title ?? "AI Coach Session",
                status: "ACTIVE",
            },
        });
    }
    async getSessions(userId) {
        return prisma_1.default.aiCoachSession.findMany({
            where: {
                userId,
            },
            orderBy: {
                updatedAt: "desc",
            },
            include: {
                messages: {
                    orderBy: {
                        createdAt: "asc",
                    },
                    take: 20,
                },
            },
        });
    }
    async getSessionById(userId, sessionId) {
        return prisma_1.default.aiCoachSession.findFirst({
            where: {
                id: sessionId,
                userId,
            },
            include: {
                messages: {
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        });
    }
    async getSessionMessages(sessionId) {
        return prisma_1.default.aiCoachMessage.findMany({
            where: {
                sessionId,
            },
            orderBy: {
                createdAt: "asc",
            },
        });
    }
    async createReminder({ userId, sessionId, type, title, body, scheduledAt, metadata, }) {
        return prisma_1.default.aiCoachReminder.create({
            data: {
                userId,
                sessionId: sessionId ?? null,
                type,
                title,
                body,
                scheduledAt,
                metadata: metadata ?? undefined,
            },
        });
    }
    async sendMessage(userId, sessionId, content) {
        const session = await this.getSessionById(userId, sessionId);
        if (!session) {
            throw new Error("Session not found");
        }
        const userMessage = await prisma_1.default.aiCoachMessage.create({
            data: {
                sessionId,
                sender: "USER",
                content,
            },
        });
        const sessionUser = await prisma_1.default.users.findUnique({
            where: { id: userId },
            select: {
                fullName: true,
                level: true,
                streak: true,
                target_final: true,
                body_mass_index: true,
            },
        });
        const aiReply = await this.generateCoachReply({
            userId,
            sessionId,
            userMessage: content,
            context: this.buildCoachContext({
                user: {
                    fullName: sessionUser?.fullName ?? "User",
                    level: sessionUser?.level ?? 0,
                    streak: sessionUser?.streak ?? 0,
                    target_final: sessionUser?.target_final ?? null,
                    body_mass_index: sessionUser?.body_mass_index ?? null,
                },
                recentMessages: session.messages.map((message) => ({
                    sender: message.sender === "USER" ? "user" : "ai",
                    content: message.content,
                })),
                activeQuests: [],
            }),
        });
        const aiMessage = await prisma_1.default.aiCoachMessage.create({
            data: {
                sessionId,
                sender: "AI",
                content: aiReply,
            },
        });
        await prisma_1.default.aiCoachSession.update({
            where: {
                id: sessionId,
            },
            data: {
                summary: aiReply,
                updatedAt: new Date(),
            },
        });
        return {
            userMessage,
            aiMessage,
        };
    }
    async generateCoachReply({ userId, sessionId, userMessage, context, }) {
        const user = await prisma_1.default.users.findUnique({
            where: {
                id: userId,
            },
            select: {
                fullName: true,
                level: true,
                streak: true,
                target_final: true,
                body_mass_index: true,
            },
        });
        const activeQuests = await prisma_1.default.userQuest.findMany({
            where: {
                userId,
                is_finished: false,
            },
            include: {
                quest: true,
            },
            take: 5,
            orderBy: {
                createdAt: "desc",
            },
        });
        const recentMessages = await prisma_1.default.aiCoachMessage.findMany({
            where: {
                sessionId,
            },
            orderBy: {
                createdAt: "desc",
            },
            take: 8,
            select: {
                sender: true,
                content: true,
            },
        });
        const coachContext = this.buildCoachContext({
            user: {
                fullName: user?.fullName ?? "User",
                level: user?.level ?? 0,
                streak: user?.streak ?? 0,
                target_final: user?.target_final ?? null,
                body_mass_index: user?.body_mass_index ?? null,
            },
            recentMessages: recentMessages
                .slice()
                .reverse()
                .map((message) => ({
                sender: message.sender === "USER" ? "user" : "ai",
                content: message.content,
            })),
            activeQuests: activeQuests.map((activeQuest) => ({
                id: activeQuest.id,
                quest: {
                    title: activeQuest.quest.title,
                    quest_category: activeQuest.quest.quest_category,
                },
            })),
        });
        try {
            const groq = (0, groq_1.ensureGroqClient)();
            const completion = await groq.chat.completions.create({
                model: "openai/gpt-oss-20b",
                messages: [
                    {
                        role: "system",
                        content: "Kamu adalah AI coach untuk BOFITXP. Jawab singkat, memotivasi, fokus pada progress user, dan jangan memberi saran yang berbahaya.",
                    },
                    {
                        role: "user",
                        content: `${coachContext}\n\nUser message: ${userMessage}`,
                    },
                ],
                temperature: 0.8,
                include_reasoning: false,
            });
            const reply = completion.choices[0]?.message?.content?.trim();
            if (reply) {
                return reply;
            }
        }
        catch (error) {
            pino_1.default.warn({ err: error }, "AI coaching fallback activated");
        }
        return "Aku lihat kamu sedang berusaha. Fokuslah pada satu langkah kecil hari ini: selesaikan quest paling sederhana dan lanjutkan momentummu dengan konsisten.";
    }
    async processMissedQuestReminders() {
        const threshold = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const overdueQuests = await prisma_1.default.userQuest.findMany({
            where: {
                is_finished: false,
                createdAt: {
                    lt: threshold,
                },
            },
            include: {
                user: true,
                quest: true,
            },
        });
        const results = [];
        for (const activeQuest of overdueQuests) {
            const now = new Date();
            const startOfDay = new Date(now);
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(startOfDay);
            endOfDay.setDate(endOfDay.getDate() + 1);
            const existingReminder = await prisma_1.default.aiCoachReminder.findFirst({
                where: {
                    userId: activeQuest.userId,
                    type: "missed_quest",
                    scheduledAt: {
                        gte: startOfDay,
                        lt: endOfDay,
                    },
                },
            });
            if (existingReminder) {
                continue;
            }
            const missedHours = Math.max(1, Math.round((Date.now() - new Date(activeQuest.createdAt).getTime()) /
                (1000 * 60 * 60)));
            const body = this.buildMissedQuestMessage({
                userName: activeQuest.user.fullName,
                questTitle: activeQuest.quest.title,
                missedHours,
            });
            const session = await prisma_1.default.aiCoachSession.findFirst({
                where: {
                    userId: activeQuest.userId,
                    status: "ACTIVE",
                },
                orderBy: {
                    updatedAt: "desc",
                },
            });
            const reminder = await this.createReminder({
                userId: activeQuest.userId,
                sessionId: session?.id,
                type: "missed_quest",
                title: "Quest tertinggal",
                body,
                scheduledAt: new Date(),
                metadata: {
                    questId: activeQuest.questId,
                    userQuestId: activeQuest.id,
                    missedHours,
                },
            });
            if (session) {
                await prisma_1.default.aiCoachMessage.create({
                    data: {
                        sessionId: session.id,
                        sender: "AI",
                        content: body,
                    },
                });
            }
            results.push({
                userId: activeQuest.userId,
                reminder,
                sessionId: session?.id,
            });
        }
        return results;
    }
    async processStreakWarnings() {
        const users = await prisma_1.default.users.findMany({
            where: { streak: { gt: 0 } },
            select: { id: true, fullName: true },
        });
        const results = [];
        for (const user of users) {
            const status = await streak_service_1.default.getStatus(user.id);
            if (!status.atRisk)
                continue;
            const startOfDay = new Date();
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(startOfDay);
            endOfDay.setDate(endOfDay.getDate() + 1);
            const existing = await prisma_1.default.aiCoachReminder.findFirst({
                where: {
                    userId: user.id,
                    type: "streak_warning",
                    scheduledAt: { gte: startOfDay, lt: endOfDay },
                },
            });
            if (existing)
                continue;
            const session = await prisma_1.default.aiCoachSession.findFirst({
                where: { userId: user.id, status: "ACTIVE" },
                orderBy: { updatedAt: "desc" },
            });
            const reminder = await this.createReminder({
                userId: user.id,
                sessionId: session?.id,
                type: "streak_warning",
                title: "Streak berisiko",
                body: `${user.fullName}, streak ${status.current} hari kamu berisiko. Selesaikan satu aktivitas hari ini.`,
                scheduledAt: new Date(),
                metadata: { streak: status.current, freezes: status.freezes },
            });
            results.push({ userId: user.id, reminder });
        }
        return results;
    }
}
exports.AiCoachService = AiCoachService;
exports.default = new AiCoachService();
