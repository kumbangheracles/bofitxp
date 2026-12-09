import { Prisma } from "../generated/prisma/client";
import prisma from "../utils/prisma";

export const MILESTONE_XP: Record<number, number> = {
  3: 10,
  7: 25,
  14: 50,
  30: 100,
  60: 150,
  100: 250,
};

export function formatDateInTimezone(at: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function dateKeyToUtc(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function diffDateKeys(from: string, to: string): number {
  return Math.round((dateKeyToUtc(to) - dateKeyToUtc(from)) / 86400000);
}

export function calculateLevel(xp: number): number {
  let level = 0;
  while (xp >= Math.floor(100 * Math.pow(level + 1, 1.35))) level++;
  return level;
}

export type StreakRecordResult = {
  streak: number;
  longestStreak: number;
  streakFreezes: number;
  milestoneXp: number;
  milestone?: number;
  freezeUsed: boolean;
  changed: boolean;
};

export class StreakService {
  async recordActivity(
    userId: string,
    at: Date,
    tx: Prisma.TransactionClient,
  ): Promise<StreakRecordResult> {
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
    if (!user) throw new Error("User not found");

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
      if (diff === 1) next = current + 1;
      else if (diff === 2 && user.streakFreezes > 0) {
        next = current + 1;
        freezeUsed = true;
      }
    }

    const freezes = Math.max(
      0,
      freezeUsed ? user.streakFreezes - 1 : user.streakFreezes,
    );
    let nextFreezes = freezes;
    if (next % 7 === 0) nextFreezes = Math.min(2, nextFreezes + 1);

    const milestone = MILESTONE_XP[next] ? next : undefined;
    const milestoneXp = milestone ? MILESTONE_XP[milestone] : 0;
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

  async getStatus(userId: string, now: Date = new Date()) {
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        streak: true,
        longestStreak: true,
        lastActiveDate: true,
        streakFreezes: true,
        timezone: true,
      },
    });
    if (!user) throw new Error("User not found");

    const timezone = user.timezone || "Asia/Jakarta";
    const today = formatDateInTimezone(now, timezone);
    const todayDone = user.lastActiveDate === today;
    const diff = user.lastActiveDate
      ? diffDateKeys(user.lastActiveDate, today)
      : 999;

    let current = user.streak ?? 0;
    if (
      user.lastActiveDate &&
      diff >= 2 &&
      !(diff === 2 && user.streakFreezes > 0)
    ) {
      current = 0;
    }
    if (!user.lastActiveDate) current = 0;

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

  async getActiveDates(userId: string, timezone: string, days: number) {
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - days);

    const [sessions, quests] = await Promise.all([
      prisma.workoutSession.findMany({
        where: { userId, endedAt: { gte: cutoff } },
        select: { endedAt: true },
      }),
      prisma.userQuest.findMany({
        where: { userId, is_finished: true, finishedAt: { gte: cutoff } },
        select: { finishedAt: true },
      }),
    ]);

    const activeDates = new Set<string>();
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

export default new StreakService();
