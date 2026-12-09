"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkoutService = exports.calculateLevel = exports.calculateWorkoutXp = exports.calculateVolume = exports.calculateE1RM = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
const workout_validation_1 = require("../validation/workout.validation");
const streak_service_1 = __importDefault(require("./streak.service"));
const calculateE1RM = (weightKg, reps) => weightKg * (1 + reps / 30);
exports.calculateE1RM = calculateE1RM;
const calculateVolume = (entries) => entries.reduce((total, entry) => total +
    entry.sets.reduce((entryTotal, set) => entryTotal +
        (set.completed && set.reps >= 1 ? set.reps * set.weightKg : 0), 0), 0);
exports.calculateVolume = calculateVolume;
const calculateWorkoutXp = (entries, totalVolumeKg) => Math.min(150, 25 + entries.length * 10 + Math.floor(totalVolumeKg / 1000));
exports.calculateWorkoutXp = calculateWorkoutXp;
const calculateLevel = (xp) => {
    let level = 0;
    while (xp >= Math.floor(100 * Math.pow(level + 1, 1.35)))
        level++;
    return level;
};
exports.calculateLevel = calculateLevel;
class WorkoutService {
    getExerciseMetrics(entry) {
        const completed = entry.sets.filter((set) => set.completed && set.reps >= 1);
        const maxWeight = completed.reduce((max, set) => Math.max(max, set.weightKg), 0);
        const maxE1RM = completed.reduce((max, set) => Math.max(max, (0, exports.calculateE1RM)(set.weightKg, set.reps)), 0);
        const volume = completed.reduce((total, set) => total + set.reps * set.weightKg, 0);
        return { maxWeight, maxE1RM, volume };
    }
    async createSession(userId, payload) {
        const parsed = await workout_validation_1.workoutSessionSchema.validate(payload, {
            abortEarly: false,
        });
        const startedAt = new Date(parsed.startedAt);
        const endedAt = new Date(parsed.endedAt);
        if (!Number.isFinite(startedAt.getTime()) ||
            !Number.isFinite(endedAt.getTime()) ||
            endedAt <= startedAt) {
            throw new Error("endedAt must be after startedAt");
        }
        const existing = await prisma_1.default.workoutSession.findUnique({
            where: { userId_clientId: { userId, clientId: parsed.clientId } },
        });
        if (existing) {
            return {
                session: existing,
                newPRs: [],
                xpEarned: 0,
                levelUp: false,
                streak: await this.getStreak(userId),
            };
        }
        const entries = parsed.entries;
        const totalVolumeKg = (0, exports.calculateVolume)(entries);
        const baseXp = (0, exports.calculateWorkoutXp)(entries, totalVolumeKg);
        const startOfToday = new Date();
        startOfToday.setUTCHours(0, 0, 0, 0);
        const todaySessions = await prisma_1.default.workoutSession.findMany({
            where: { userId, endedAt: { gte: startOfToday } },
            select: { xpEarned: true },
        });
        const xpEarned = Math.max(0, Math.min(baseXp, 300 - todaySessions.reduce((sum, session) => sum + session.xpEarned, 0)));
        return prisma_1.default.$transaction(async (tx) => {
            const session = await tx.workoutSession.create({
                data: {
                    userId,
                    clientId: parsed.clientId,
                    routineId: parsed.routineId ?? null,
                    startedAt,
                    endedAt,
                    durationSec: Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000),
                    totalVolumeKg,
                    xpEarned,
                    entries,
                },
            });
            const newPRs = [];
            for (const entry of entries) {
                const metrics = this.getExerciseMetrics(entry);
                const candidates = [
                    { type: "MAX_WEIGHT", value: metrics.maxWeight },
                    { type: "MAX_E1RM", value: metrics.maxE1RM },
                    { type: "MAX_VOLUME", value: metrics.volume },
                ];
                for (const candidate of candidates) {
                    if (candidate.value <= 0)
                        continue;
                    const previous = await tx.personalRecord.findUnique({
                        where: {
                            userId_exerciseId_type: {
                                userId,
                                exerciseId: entry.exerciseId,
                                type: candidate.type,
                            },
                        },
                    });
                    if (!previous || candidate.value > previous.value) {
                        await tx.personalRecord.upsert({
                            where: {
                                userId_exerciseId_type: {
                                    userId,
                                    exerciseId: entry.exerciseId,
                                    type: candidate.type,
                                },
                            },
                            create: {
                                userId,
                                exerciseId: entry.exerciseId,
                                type: candidate.type,
                                value: candidate.value,
                                sessionId: session.id,
                                achievedAt: endedAt,
                            },
                            update: {
                                value: candidate.value,
                                sessionId: session.id,
                                achievedAt: endedAt,
                            },
                        });
                        newPRs.push({
                            exerciseId: entry.exerciseId,
                            type: candidate.type,
                            value: candidate.value,
                        });
                    }
                }
            }
            const originalUser = await tx.users.findUnique({
                where: { id: userId },
                select: { xp: true, level: true },
            });
            if (!originalUser)
                throw new Error("User not found");
            const streakResult = await streak_service_1.default.recordActivity(userId, endedAt, tx);
            const userAfterStreak = await tx.users.findUnique({
                where: { id: userId },
                select: { xp: true },
            });
            if (!userAfterStreak)
                throw new Error("User not found");
            const totalXp = (userAfterStreak.xp ?? 0) + xpEarned;
            const level = (0, exports.calculateLevel)(totalXp);
            const levelUp = level > (originalUser.level ?? 0);
            await tx.users.update({
                where: { id: userId },
                data: { xp: totalXp, level },
            });
            return {
                session,
                newPRs,
                xpEarned,
                levelUp,
                streak: streakResult.streak,
                milestoneXp: streakResult.milestoneXp,
                milestone: streakResult.milestone,
            };
        });
    }
    async listSessions(userId, page, limit) {
        const safePage = Number.isFinite(page) && page > 0 ? page : 1;
        const safeLimit = Number.isFinite(limit)
            ? Math.min(100, Math.max(1, limit))
            : 20;
        const [sessions, total] = await prisma_1.default.$transaction([
            prisma_1.default.workoutSession.findMany({
                where: { userId },
                orderBy: { endedAt: "desc" },
                skip: (safePage - 1) * safeLimit,
                take: safeLimit,
            }),
            prisma_1.default.workoutSession.count({ where: { userId } }),
        ]);
        return { sessions, total, totalPages: Math.ceil(total / safeLimit) };
    }
    async getSession(userId, id) {
        return prisma_1.default.workoutSession.findFirst({ where: { id, userId } });
    }
    async deleteSession(userId, id) {
        await prisma_1.default.$transaction(async (tx) => {
            const session = await tx.workoutSession.findFirst({
                where: { id, userId },
            });
            if (!session)
                throw new Error("Session not found");
            await tx.workoutSession.delete({ where: { id } });
            await this.recalculatePersonalRecords(tx, userId);
        });
    }
    async recalculatePersonalRecords(tx, userId) {
        await tx.personalRecord.deleteMany({ where: { userId } });
        const sessions = await tx.workoutSession.findMany({
            where: { userId },
            orderBy: { endedAt: "asc" },
        });
        for (const session of sessions) {
            for (const entry of session.entries) {
                const metrics = this.getExerciseMetrics(entry);
                const candidates = [
                    { type: "MAX_WEIGHT", value: metrics.maxWeight },
                    { type: "MAX_E1RM", value: metrics.maxE1RM },
                    { type: "MAX_VOLUME", value: metrics.volume },
                ];
                for (const candidate of candidates) {
                    if (candidate.value <= 0)
                        continue;
                    const previous = await tx.personalRecord.findUnique({
                        where: {
                            userId_exerciseId_type: {
                                userId,
                                exerciseId: entry.exerciseId,
                                type: candidate.type,
                            },
                        },
                    });
                    if (!previous || candidate.value > previous.value) {
                        await tx.personalRecord.upsert({
                            where: {
                                userId_exerciseId_type: {
                                    userId,
                                    exerciseId: entry.exerciseId,
                                    type: candidate.type,
                                },
                            },
                            create: {
                                userId,
                                exerciseId: entry.exerciseId,
                                type: candidate.type,
                                value: candidate.value,
                                sessionId: session.id,
                                achievedAt: session.endedAt,
                            },
                            update: {
                                value: candidate.value,
                                sessionId: session.id,
                                achievedAt: session.endedAt,
                            },
                        });
                    }
                }
            }
        }
    }
    async getLastPerformance(userId, exerciseId) {
        const session = await prisma_1.default.workoutSession.findFirst({
            where: { userId, entries: { some: { exerciseId } } },
            orderBy: { endedAt: "desc" },
        });
        if (!session)
            return null;
        const entry = session.entries.find((item) => item.exerciseId === exerciseId);
        return {
            sessionId: session.id,
            endedAt: session.endedAt,
            entry: entry ?? null,
        };
    }
    async getProgress(userId, exerciseId, range) {
        const where = { userId };
        if (range !== "all") {
            const days = range === "90d" ? 90 : 30;
            const cutoff = new Date();
            cutoff.setUTCDate(cutoff.getUTCDate() - days);
            where.endedAt = { gte: cutoff };
        }
        const sessions = await prisma_1.default.workoutSession.findMany({
            where,
            orderBy: { endedAt: "asc" },
        });
        const points = sessions.flatMap((session) => {
            const entry = session.entries.find((item) => item.exerciseId === exerciseId);
            if (!entry)
                return [];
            const metrics = this.getExerciseMetrics(entry);
            return [
                {
                    date: session.endedAt.toISOString().slice(0, 10),
                    bestWeightKg: metrics.maxWeight,
                    bestE1rm: metrics.maxE1RM,
                    volumeKg: metrics.volume,
                },
            ];
        });
        const records = await prisma_1.default.personalRecord.findMany({
            where: { userId, exerciseId },
        });
        const prs = {
            maxWeight: records.find((record) => record.type === "MAX_WEIGHT")?.value ?? null,
            maxE1rm: records.find((record) => record.type === "MAX_E1RM")?.value ?? null,
            maxVolume: records.find((record) => record.type === "MAX_VOLUME")?.value ?? null,
        };
        return { points, prs };
    }
    async getStreak(userId) {
        const user = await prisma_1.default.users.findUnique({
            where: { id: userId },
            select: { streak: true },
        });
        return user?.streak ?? 0;
    }
}
exports.WorkoutService = WorkoutService;
exports.default = new WorkoutService();
