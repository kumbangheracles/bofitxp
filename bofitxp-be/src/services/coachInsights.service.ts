import { COACH_INSIGHT_RULES } from "../constants/coachInsightRules";
import prisma from "../utils/prisma";
import coachContextService, { CoachContext } from "./coachContext.service";
import { diffDateKeys } from "./streak.service";

export type CoachInsightSeverity = "info" | "warn" | "positive";

export type CoachInsightParams = Record<string, string | number>;

export interface CoachInsight {
  code: string;
  severity: CoachInsightSeverity;
  params: CoachInsightParams;
}

const SEVERITY_ORDER: Record<CoachInsightSeverity, number> = {
  warn: 0,
  positive: 1,
  info: 2,
};

export const rankInsights = (
  insights: CoachInsight[],
  limit: number = COACH_INSIGHT_RULES.maxInsights,
): CoachInsight[] =>
  [...insights]
    .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
    .slice(0, limit);

export const computeInsights = (context: CoachContext): CoachInsight[] => {
  if (!context.privacy.useActivityData) {
    return [];
  }

  const insights: CoachInsight[] = [];
  const today = context.last14Days[context.last14Days.length - 1]?.date;
  const hasAnyActivity =
    context.last14Days.some(
      (day) => day.workouts > 0 || day.questsDone > 0,
    ) || context.workouts.recentPRs.length > 0;
  const lastWorkoutDay = [...context.last14Days]
    .reverse()
    .find((day) => day.workouts > 0);

  if (
    context.streak &&
    !context.streak.todayDone &&
    context.streak.current >= COACH_INSIGHT_RULES.streakAtRiskMin
  ) {
    insights.push({
      code: "STREAK_AT_RISK",
      severity: "warn",
      params: { streak: context.streak.current },
    });
  }

  if (!hasAnyActivity) {
    insights.push({ code: "NO_DATA_YET", severity: "info", params: {} });
  } else if (today) {
    const inactiveDays = lastWorkoutDay
      ? diffDateKeys(lastWorkoutDay.date, today)
      : context.last14Days.length;

    if (inactiveDays >= COACH_INSIGHT_RULES.inactiveDays) {
      insights.push({
        code: "INACTIVE_N_DAYS",
        severity: "warn",
        params: { days: inactiveDays },
      });
    }
  }

  const { last7d, prev7d } = context.workouts;
  const dropped =
    prev7d.sessions >= COACH_INSIGHT_RULES.volumePrevMinSessions &&
    prev7d.volumeKg > 0 &&
    last7d.volumeKg <= prev7d.volumeKg * COACH_INSIGHT_RULES.volumeDropRatio;

  if (dropped) {
    insights.push({
      code: "VOLUME_DROP",
      severity: "warn",
      params: {
        percent: Math.round((1 - last7d.volumeKg / prev7d.volumeKg) * 100),
        last7dVolumeKg: Math.round(last7d.volumeKg),
        prev7dVolumeKg: Math.round(prev7d.volumeKg),
      },
    });
  } else if (
    last7d.sessions >= COACH_INSIGHT_RULES.volumeUpMinSessions &&
    prev7d.sessions >= COACH_INSIGHT_RULES.volumeUpMinSessions &&
    prev7d.volumeKg > 0 &&
    last7d.volumeKg > prev7d.volumeKg
  ) {
    insights.push({
      code: "VOLUME_UP_STEADY",
      severity: "positive",
      params: {
        percent: Math.round((last7d.volumeKg / prev7d.volumeKg - 1) * 100),
        last7dVolumeKg: Math.round(last7d.volumeKg),
        prev7dVolumeKg: Math.round(prev7d.volumeKg),
      },
    });
  }

  if (today) {
    const recentPr = context.workouts.recentPRs.find((pr) => {
      const diff = diffDateKeys(pr.date, today);
      return diff >= 0 && diff < COACH_INSIGHT_RULES.prWindowDays;
    });

    if (recentPr) {
      insights.push({
        code: "NEW_PR",
        severity: "positive",
        params: {
          exercise: recentPr.exercise,
          type: recentPr.type,
          value: recentPr.value,
        },
      });
    }
  }

  const completionRate = context.quests.completionRate7d;
  if (completionRate !== null) {
    const percent = Math.round(completionRate * 100);
    if (completionRate < COACH_INSIGHT_RULES.questLowRate) {
      insights.push({
        code: "QUEST_COMPLETION_LOW",
        severity: "warn",
        params: { percent },
      });
    } else if (completionRate >= COACH_INSIGHT_RULES.questGoodRate) {
      insights.push({
        code: "QUEST_STREAK_GOOD",
        severity: "positive",
        params: { percent },
      });
    }
  }

  return insights;
};

export class CoachInsightsService {
  async getForUser(
    userId: string,
    now: Date = new Date(),
  ): Promise<CoachInsight[]> {
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: { timezone: true },
    });

    if (!user) throw new Error("User not found");

    const tz = user.timezone || "Asia/Jakarta";
    const context = await coachContextService.buildCoachContext(userId, {
      now,
      tz,
      lang: "id",
    });

    return rankInsights(computeInsights(context));
  }
}

export default new CoachInsightsService();
