import { Prisma } from "../generated/prisma/client";
import prisma from "../utils/prisma";
import { formatDateInTimezone } from "./streak.service";
import streakService from "./streak.service";
import logger from "../utils/pino";

export type CoachLanguage = "en" | "id";

export interface ExerciseSummary {
  name: string;
  topSet: string;
}

export interface RecentSession {
  date: string;
  durationMin: number;
  volumeKg: number;
  exercises: ExerciseSummary[];
}

export interface RecentPR {
  exercise: string;
  type: string;
  value: number;
  date: string;
}

export interface DailyActivity {
  date: string;
  workouts: number;
  questsDone: number;
}

export interface WorkoutStats {
  sessions: number;
  volumeKg: number;
  activeDays: number;
}

export interface CoachContextProfile {
  firstName: string;
  age: number | null;
  gender: string | null;
  heightCm: number | null;
  weightKg: number | null;
  bmi: number | null;
  goal: string | null;
  language: CoachLanguage;
}

export interface CoachContextProgress {
  level: number;
  xp: number;
}

export interface CoachContextStreak {
  current: number;
  longest: number;
  freezes: number;
  todayDone: boolean;
  atRisk: boolean;
}

export interface CoachContextQuest {
  id: string;
  title: string;
  category: string;
  difficulty: string;
}

export interface CoachContextQuestFinished {
  id: string;
  title: string;
  category: string;
  finishedAt: string;
}

export interface CoachContextQuests {
  active: CoachContextQuest[];
  finishedRecent: CoachContextQuestFinished[];
  completionRate7d: number | null;
}

export interface CoachContextWorkouts {
  last7d: WorkoutStats;
  prev7d: WorkoutStats;
  recentSessions: RecentSession[];
  recentPRs: RecentPR[];
}

export interface CoachContextPrivacy {
  useActivityData: boolean;
}

export interface CoachContext {
  generatedAt: string;
  privacy: CoachContextPrivacy;
  profile: CoachContextProfile;
  progress: CoachContextProgress;
  streak: CoachContextStreak | null;
  last14Days: DailyActivity[];
  workouts: CoachContextWorkouts;
  quests: CoachContextQuests;
}

interface BuildCoachContextInput {
  now: Date;
  tz: string;
  lang: CoachLanguage;
}

interface RawExerciseEntry {
  exerciseId: string;
  exerciseName: string;
  order: number;
  sets: Array<{
    setNumber: number;
    reps: number;
    weightKg: number;
    completed: boolean;
  }>;
}

interface RawSetLog {
  setNumber: number;
  reps: number;
  weightKg: number;
  completed: boolean;
}

export class CoachContextService {
  async buildCoachContext(
    userId: string,
    input: BuildCoachContextInput,
  ): Promise<CoachContext> {
    const { now, tz, lang } = input;

    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        fullName: true,
        age: true,
        gender: true,
        body_weight: true,
        body_height: true,
        body_mass_index: true,
        target_final: true,
        level: true,
        xp: true,
        coachUseActivityData: true,
      },
    });

    if (!user) {
      throw new Error("User not found");
    }

    const profile: CoachContextProfile = {
      firstName: user.fullName ?? "User",
      age: user.age ?? null,
      gender: user.gender ?? null,
      heightCm: user.body_height ?? null,
      weightKg: user.body_weight ?? null,
      bmi: user.body_mass_index ?? null,
      goal: user.target_final ?? null,
      language: lang,
    };

    const progress: CoachContextProgress = {
      level: user.level ?? 0,
      xp: user.xp ?? 0,
    };

    const useActivityData = user.coachUseActivityData !== false;

    let streak: CoachContextStreak | null = null;
    let last14Days: DailyActivity[] = [];
    let workouts: CoachContextWorkouts = {
      last7d: { sessions: 0, volumeKg: 0, activeDays: 0 },
      prev7d: { sessions: 0, volumeKg: 0, activeDays: 0 },
      recentSessions: [],
      recentPRs: [],
    };
    let quests: CoachContextQuests = {
      active: [],
      finishedRecent: [],
      completionRate7d: null,
    };

    if (useActivityData) {
      try {
        const status = await streakService.getStatus(userId, now);
        streak = {
          current: status.current,
          longest: status.longest,
          freezes: status.freezes,
          todayDone: status.todayDone,
          atRisk: status.atRisk,
        };
      } catch (error) {
        logger.warn({ err: error, userId }, "Gagal mengambil status streak");
      }

      last14Days = await this.buildLast14Days(userId, now, tz);
      workouts = await this.buildWorkoutStats(userId, now, tz);
      quests = await this.buildQuestContext(userId, now, tz);
    }

    return {
      generatedAt: now.toISOString(),
      privacy: { useActivityData },
      profile,
      progress,
      streak,
      last14Days,
      workouts,
      quests,
    };
  }

  private async buildLast14Days(
    userId: string,
    now: Date,
    tz: string,
  ): Promise<DailyActivity[]> {
    const days: DailyActivity[] = [];

    const cutoff = new Date(now);
    cutoff.setUTCDate(cutoff.getUTCDate() - 13);

    const [sessions, finishedQuests] = await Promise.all([
      prisma.workoutSession.findMany({
        where: {
          userId,
          endedAt: { gte: cutoff },
        },
        select: { endedAt: true },
      }),
      prisma.userQuest.findMany({
        where: {
          userId,
          is_finished: true,
          finishedAt: { gte: cutoff },
        },
        select: { finishedAt: true },
      }),
    ]);

    for (let i = 13; i >= 0; i--) {
      const d = new Date(now);
      d.setUTCDate(d.getUTCDate() - i);
      const dateStr = formatDateInTimezone(d, tz);

      const workoutCount = sessions.filter(
        (s) => formatDateInTimezone(s.endedAt, tz) === dateStr,
      ).length;

      const questCount = finishedQuests.filter(
        (q) =>
          q.finishedAt != null &&
          formatDateInTimezone(q.finishedAt, tz) === dateStr,
      ).length;

      days.push({
        date: dateStr,
        workouts: workoutCount,
        questsDone: questCount,
      });
    }

    return days;
  }

  private async buildWorkoutStats(
    userId: string,
    now: Date,
    tz: string,
  ): Promise<CoachContextWorkouts> {
    const cutoff14 = new Date(now);
    cutoff14.setUTCDate(cutoff14.getUTCDate() - 13);

    const allSessions = await prisma.workoutSession.findMany({
      where: {
        userId,
        endedAt: { gte: cutoff14 },
      },
      select: {
        id: true,
        endedAt: true,
        durationSec: true,
        totalVolumeKg: true,
        entries: true,
      },
      orderBy: { endedAt: "desc" },
      take: 50,
    });

    const last7dSessions: typeof allSessions = [];
    const prev7dSessions: typeof allSessions = [];
    const last7dDates = new Set<string>();
    const prev7dDates = new Set<string>();

    const nowTime = now.getTime();

    for (const session of allSessions) {
      const sessionTime = session.endedAt.getTime();
      const diffDays = Math.floor(
        (nowTime - sessionTime) / (1000 * 60 * 60 * 24),
      );

      if (diffDays <= 6) {
        last7dSessions.push(session);
        last7dDates.add(formatDateInTimezone(session.endedAt, tz));
      } else if (diffDays <= 13) {
        prev7dSessions.push(session);
        prev7dDates.add(formatDateInTimezone(session.endedAt, tz));
      }
    }

    const last7d: WorkoutStats = {
      sessions: last7dSessions.length,
      volumeKg: last7dSessions.reduce(
        (sum, s) => sum + Number(s.totalVolumeKg || 0),
        0,
      ),
      activeDays: last7dDates.size,
    };

    const prev7d: WorkoutStats = {
      sessions: prev7dSessions.length,
      volumeKg: prev7dSessions.reduce(
        (sum, s) => sum + Number(s.totalVolumeKg || 0),
        0,
      ),
      activeDays: prev7dDates.size,
    };

    const recentSessions: RecentSession[] = allSessions
      .slice(0, 5)
      .map((session) => {
        const rawEntries =
          (session.entries as unknown as RawExerciseEntry[]) ?? [];

        const exerciseSummaries = rawEntries
          .slice(0, 5)
          .map((entry) => {
            const completedSets = entry.sets.filter(
              (s: RawSetLog) => s.completed && s.reps >= 1,
            );

            if (completedSets.length === 0) {
              return { name: entry.exerciseName, topSet: "-" };
            }

            const topSet = completedSets.reduce(
              (max: RawSetLog, s: RawSetLog) =>
                s.weightKg > max.weightKg ? s : max,
              completedSets[0],
            );

            return {
              name: entry.exerciseName,
              topSet: `${topSet.weightKg} kg x ${topSet.reps}`,
            };
          });

        return {
          date: formatDateInTimezone(session.endedAt, tz),
          durationMin: Math.floor(Number(session.durationSec || 0) / 60),
          volumeKg: Number(session.totalVolumeKg || 0),
          exercises: exerciseSummaries,
        };
      });

    const recentPRsData = await prisma.personalRecord.findMany({
      where: { userId },
      orderBy: { achievedAt: "desc" },
      take: 5,
    });

    const recentPRs: RecentPR[] = recentPRsData.map((pr) => ({
      exercise: pr.exerciseId,
      type: pr.type,
      value: Number(pr.value),
      date: formatDateInTimezone(pr.achievedAt, tz),
    }));

    return {
      last7d,
      prev7d,
      recentSessions,
      recentPRs,
    };
  }

  private async buildQuestContext(
    userId: string,
    now: Date,
    tz: string,
  ): Promise<CoachContextQuests> {
    const activeQuests = await prisma.userQuest.findMany({
      where: {
        userId,
        is_finished: false,
      },
      include: {
        quest: true,
      },
      take: 5,
      orderBy: { createdAt: "desc" },
    });

    const active: CoachContextQuest[] = activeQuests.map((uq) => ({
      id: uq.id,
      title: uq.quest.title,
      category: uq.quest.quest_category,
      difficulty: uq.quest.difficulty,
    }));

    const cutoff14 = new Date(now);
    cutoff14.setUTCDate(cutoff14.getUTCDate() - 13);

    const finishedQuests = await prisma.userQuest.findMany({
      where: {
        userId,
        is_finished: true,
        finishedAt: { gte: cutoff14 },
      },
      include: {
        quest: true,
      },
      take: 5,
      orderBy: { finishedAt: "desc" },
    });

    const finishedRecent: CoachContextQuestFinished[] =
      finishedQuests.map((uq) => ({
        id: uq.id,
        title: uq.quest.title,
        category: uq.quest.quest_category,
        finishedAt: uq.finishedAt
          ? formatDateInTimezone(uq.finishedAt, tz)
          : "",
      }));

    const cutoff7 = new Date(now);
    cutoff7.setUTCDate(cutoff7.getUTCDate() - 6);

    const created7d = await prisma.userQuest.findMany({
      where: { userId, createdAt: { gte: cutoff7 } },
      select: { is_finished: true },
    });

    const completionRate7d =
      created7d.length > 0
        ? created7d.filter((quest) => quest.is_finished).length /
          created7d.length
        : null;

    return { active, finishedRecent, completionRate7d };
  }
}

export default new CoachContextService();