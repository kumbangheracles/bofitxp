"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreakService = exports.MILESTONE_XP = void 0;
exports.formatDateInTimezone = formatDateInTimezone;
exports.dateKeyToUtc = dateKeyToUtc;
exports.diffDateKeys = diffDateKeys;
exports.calculateLevel = calculateLevel;
const prisma_1 = __importDefault(require("../utils/prisma"));
exports.MILESTONE_XP = {
    3: 10,
    7: 25,
    14: 50,
    30: 100,
    60: 150,
    100: 250,
};
function formatDateInTimezone(at, timezone) {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(at);
    const value = (type) => parts.find((part) => part.type === type)?.value ?? "";
    return `${value("year")}-${value("month")}-${value("day")}`;
}
function dateKeyToUtc(key) {
    const [year, month, day] = key.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
}
function diffDateKeys(from, to) {
    return Math.round((dateKeyToUtc(to) - dateKeyToUtc(from)) / 86400000);
}
function calculateLevel(xp) {
    let level = 0;
    while (xp >= Math.floor(100 * Math.pow(level + 1, 1.35)))
        level++;
    return level;
}
class StreakService {
    async recordActivity(userId, at, tx) {
        const user = await tx.users.findUnique({
            where: { id: userId },
            select: {
                streak: true,
                longestStreak: true,
                lastActiveDate: true,
                streakFreezes: true,
                timezone: true,
                xp: true,
                level: true,
            },
        });
        if (!user)
            throw new Error("User not found");
        const timezone = user.timezone || "Asia/Jakarta";
        const today = formatDateInTimezone(at, timezone);
        const current = user.streak ?? 0;
        if (user.lastActiveDate === today) {
            return {
                streak: current,
                longestStreak: user.longestStreak,
                streakFreezes: user.streakFreezes,
                milestoneXp: 0,
                freezeUsed: false,
                changed: false,
            };
        }
        let next = 1;
        let freezeUsed = false;
        if (user.lastActiveDate) {
            const diff = diffDateKeys(user.lastActiveDate, today);
            if (diff === 1)
                next = current + 1;
            else if (diff === 2 && user.streakFreezes > 0) {
                next = current + 1;
                freezeUsed = true;
            }
        }
        const freezes = Math.max(0, freezeUsed ? user.streakFreezes - 1 : user.streakFreezes);
        let nextFreezes = freezes;
        if (next % 7 === 0)
            nextFreezes = Math.min(2, nextFreezes + 1);
        const milestone = exports.MILESTONE_XP[next] ? next : undefined;
        const milestoneXp = milestone ? exports.MILESTONE_XP[milestone] : 0;
        const longestStreak = Math.max(user.longestStreak, next);
        const totalXp = (user.xp ?? 0) + milestoneXp;
        await tx.users.update({
            where: { id: userId },
            data: {
                streak: next,
                longestStreak,
                lastActiveDate: today,
                streakFreezes: nextFreezes,
                xp: totalXp,
                level: calculateLevel(totalXp),
            },
        });
        return {
            streak: next,
            longestStreak,
            streakFreezes: nextFreezes,
            milestoneXp,
            milestone,
            freezeUsed,
            changed: true,
        };
    }
    async getStatus(userId) {
        const user = await prisma_1.default.users.findUnique({
            where: { id: userId },
            select: {
                streak: true,
                longestStreak: true,
                lastActiveDate: true,
                streakFreezes: true,
                timezone: true,
            },
        });
        if (!user)
            throw new Error("User not found");
        const timezone = user.timezone || "Asia/Jakarta";
        const today = formatDateInTimezone(new Date(), timezone);
        const todayDone = user.lastActiveDate === today;
        const diff = user.lastActiveDate
            ? diffDateKeys(user.lastActiveDate, today)
            : 999;
        let current = user.streak ?? 0;
        if (user.lastActiveDate &&
            diff >= 2 &&
            !(diff === 2 && user.streakFreezes > 0)) {
            current = 0;
        }
        if (!user.lastActiveDate)
            current = 0;
        const activeDates = await this.getActiveDates(userId, timezone, 28);
        return {
            current,
            longest: user.longestStreak,
            freezes: user.streakFreezes,
            todayDone,
            atRisk: current > 0 && !todayDone,
            timezone,
            activeDates,
        };
    }
    async getActiveDates(userId, timezone, days) {
        const cutoff = new Date();
        cutoff.setUTCDate(cutoff.getUTCDate() - days);
        const [sessions, quests] = await Promise.all([
            prisma_1.default.workoutSession.findMany({
                where: { userId, endedAt: { gte: cutoff } },
                select: { endedAt: true },
            }),
            prisma_1.default.userQuest.findMany({
                where: { userId, is_finished: true, finishedAt: { gte: cutoff } },
                select: { finishedAt: true },
            }),
        ]);
        const activeDates = new Set();
        for (const session of sessions) {
            activeDates.add(formatDateInTimezone(session.endedAt, timezone));
        }
        for (const quest of quests) {
            if (quest.finishedAt)
                activeDates.add(formatDateInTimezone(quest.finishedAt, timezone));
        }
        return [...activeDates].sort();
    }
}
exports.StreakService = StreakService;
exports.default = new StreakService();
