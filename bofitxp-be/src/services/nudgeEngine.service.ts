import {
  NUDGE_CATALOG,
  NUDGE_LIMITS,
  NudgeCode,
  NudgeRule,
} from "../constants/nudgeCatalog";
import prisma from "../utils/prisma";
import pushSenderService, { PushSenderService } from "./pushSender.service";
import { formatDateInTimezone } from "./streak.service";
import coachInsightsService from "./coachInsights.service";

type NudgeChannel = "IN_APP" | "PUSH";

export interface NudgeCandidate {
  code: NudgeCode;
  params: Record<string, string | number>;
  deepLink: string;
}
interface EvaluateResult {
  created: boolean;
  channel?: NudgeChannel;
  code?: NudgeCode;
  reason?: string;
}
const db = prisma as any;

function getHourInTimezone(at: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  return Number(parts.find((p) => p.type === "hour")?.value ?? "0");
}
function isInQuietHours(at: Date, timezone: string): boolean {
  const h = getHourInTimezone(at, timezone);
  return h >= NUDGE_LIMITS.quietStartHour || h < NUDGE_LIMITS.quietEndHour;
}

function isInWindow(at: Date, timezone: string, rule: NudgeRule): boolean {
  const h = getHourInTimezone(at, timezone);
  return h >= rule.windowStartHour && h <= rule.windowEndHour;
}

function isCategoryEnabled(prefs: any, category: string): boolean {
  if (prefs.pushEnabled === false) return false;
  if (category === "streak") return prefs.pushStreak !== false;
  if (category === "quests") return prefs.pushQuests !== false;
  if (category === "summary") return prefs.pushSummary !== false;
  if (category === "coach" || category === "workout")
    return prefs.pushCoach !== false;
  return true;
}
export function shouldBackoff(
  recent: Array<{
    dismissedAt?: Date | null;
    openedAt?: Date | null;
    actedAt?: Date | null;
  }>,
): boolean {
  if (recent.length < NUDGE_LIMITS.backoffDismissals) return false;
  return recent
    .slice(0, NUDGE_LIMITS.backoffDismissals)
    .every((n) => !!n.dismissedAt && !n.openedAt && !n.actedAt);
}

export class NudgeEngineService {
  constructor(
    private readonly pushSender: PushSenderService = pushSenderService,
  ) {}

  async evaluate(
    userId: string,
    now: Date = new Date(),
  ): Promise<EvaluateResult> {
    const user = await db.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        timezone: true,
        coachUseActivityData: true,
        pushEnabled: true,
        pushStreak: true,
        pushQuests: true,
        pushSummary: true,
        pushCoach: true,
        bubbleEnabled: true,
      },
    });
    if (!user) return { created: false, reason: "user_not_found" };
    const tz = user.timezone || "Asia/Jakarta";
    const dateKey = formatDateInTimezone(now, tz);
    const [lastSeen, activeDeviceCount, todayNudges, recentNudges] =
      await Promise.all([
        db.userSession.findFirst({
          where: { userId },
          orderBy: { lastSeenAt: "desc" },
          select: { lastSeenAt: true },
        }),
        db.pushDevice.count({ where: { userId, enabled: true } }),
        db.aiCoachReminder.findMany({
          where: { userId, dateKey },
          select: { channel: true },
        }),
        db.aiCoachReminder.findMany({
          where: { userId, code: { not: null } },
          orderBy: { createdAt: "desc" },
          take: 10,
          select: {
            code: true,
            dismissedAt: true,
            openedAt: true,
            actedAt: true,
            createdAt: true,
            channel: true,
          },
        }),
      ]);
    const lastSeenAt: Date | null = lastSeen?.lastSeenAt ?? null;
    const foreground =
      !!lastSeenAt &&
      now.getTime() - new Date(lastSeenAt).getTime() <= 2 * 60 * 1000;
    const recentlyOpened =
      !!lastSeenAt &&
      now.getTime() - new Date(lastSeenAt).getTime() <=
        NUDGE_LIMITS.recentOpenMinutes * 60 * 1000;
    const pushCountToday = todayNudges.filter(
      (n: any) => n.channel === "PUSH",
    ).length;
    const inAppCountToday = todayNudges.filter(
      (n: any) => n.channel === "IN_APP",
    ).length;
    const inBackoff = shouldBackoff(recentNudges);
    const backoffActive =
      inBackoff &&
      !!recentNudges[0] &&
      now.getTime() - new Date(recentNudges[0].createdAt).getTime() <=
        NUDGE_LIMITS.backoffDays * 24 * 60 * 60 * 1000;
    const pushSentInBackoffWindow = backoffActive
      ? (await this.pushCountInWindow(userId, now, NUDGE_LIMITS.backoffPushPerDays)) >= 1
      : false;
    const pushLimit = NUDGE_LIMITS.pushPerDay;
    const inAppLimit = backoffActive
      ? NUDGE_LIMITS.backoffInAppPerDay
      : NUDGE_LIMITS.inAppPerDay;

    const candidate = await this.pickCandidate(userId, now, tz, user);
    if (!candidate) return { created: false, reason: "no_candidate" };
    const rule = NUDGE_CATALOG[candidate.code];
    if (!isCategoryEnabled(user, rule.category))
      return { created: false, reason: "category_disabled" };
    if (!isInWindow(now, tz, rule) && candidate.code !== "NEW_PR_CELEBRATE")
      return { created: false, reason: "outside_window" };
    if (
      await db.aiCoachReminder.findFirst({
        where: { userId, code: candidate.code, dateKey },
        select: { id: true },
      })
    )
      return { created: false, reason: "duplicate" };
    const cooldownSince = new Date(
      now.getTime() - rule.cooldownHours * 60 * 60 * 1000,
    );
    if (
      recentNudges.find(
        (n: any) =>
          n.code === candidate.code && new Date(n.createdAt) >= cooldownSince,
      )
    )
      return { created: false, reason: "cooldown" };

    let channel: NudgeChannel;
    if (foreground) {
      if (!user.bubbleEnabled)
        return { created: false, reason: "bubble_disabled" };
      if (inAppCountToday >= inAppLimit)
        return { created: false, reason: "inapp_limit" };
      channel = "IN_APP";
    } else {
      if (isInQuietHours(now, tz))
        return { created: false, reason: "quiet_hours" };
      if (pushCountToday >= pushLimit || pushSentInBackoffWindow)
        return { created: false, reason: "push_limit" };
      if (activeDeviceCount <= 0)
        return { created: false, reason: "no_device" };
      if (recentlyOpened && candidate.code !== "NEW_PR_CELEBRATE")
        return { created: false, reason: "recently_opened" };
      channel = "PUSH";
    }

    const dedupeKey = this.dedupeKey(userId, candidate.code, dateKey);
    let created: any;
    try {
      created = await db.aiCoachReminder.create({
        data: {
          userId,
          type: this.mapType(candidate.code),
          title: candidate.code,
          body: candidate.code,
          status: "PENDING",
          scheduledAt: now,
          code: candidate.code,
          category: rule.category,
          channel,
          priority: rule.priority,
          expiresAt: new Date(
            now.getTime() + rule.expiresAfterHours * 60 * 60 * 1000,
          ),
          deepLink: candidate.deepLink,
          dateKey,
          dedupeKey,
          metadata: { params: candidate.params, version: 1 },
        },
      });
    } catch (err: any) {
      if (err?.code === "P2002")
        return { created: false, reason: "duplicate_race" };
      throw err;
    }

    if (channel === "PUSH") {
      try {
        await this.sendPush(userId, candidate, rule.category);
        await db.aiCoachReminder
          .update({
            where: { id: created.id },
            data: { status: "SENT", sentAt: now },
          })
          .catch(() => undefined);
      } catch {
        // keep PENDING for observability; dedupe prevents spam retry within day
      }
    }
    return { created: true, channel, code: candidate.code };
  }

  async createDirectNudge(
    userId: string,
    candidate: NudgeCandidate,
    now: Date = new Date(),
  ): Promise<EvaluateResult> {
    const user = await db.users.findUnique({
      where: { id: userId },
      select: { timezone: true, bubbleEnabled: true, coachUseActivityData: true },
    });
    if (!user) return { created: false, reason: "user_not_found" };
    if (user.coachUseActivityData === false) return { created: false, reason: "activity_data_disabled" };
    const tz = user.timezone || "Asia/Jakarta";
    const dateKey = formatDateInTimezone(now, tz);
    const rule = NUDGE_CATALOG[candidate.code];
    if (!user.bubbleEnabled)
      return { created: false, reason: "bubble_disabled" };
    const dedupeKey = this.dedupeKey(userId, candidate.code, dateKey);
    if (
      await db.aiCoachReminder.findFirst({
        where: { OR: [{ dedupeKey }, { userId, code: candidate.code, dateKey }] },
        select: { id: true },
      })
    )
      return { created: false, reason: "duplicate" };

    const [todayNudges, recentNudges] = await Promise.all([
      db.aiCoachReminder.findMany({ where: { userId, dateKey }, select: { channel: true } }),
      db.aiCoachReminder.findMany({
        where: { userId, code: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { code: true, dismissedAt: true, openedAt: true, actedAt: true, createdAt: true, channel: true },
      }),
    ]);
    const inAppCountToday = todayNudges.filter((n: any) => n.channel === "IN_APP").length;
    const inBackoff = shouldBackoff(recentNudges);
    const backoffActive = inBackoff && !!recentNudges[0] && (now.getTime() - new Date(recentNudges[0].createdAt).getTime() <= NUDGE_LIMITS.backoffDays * 24 * 60 * 60 * 1000);
    const inAppLimit = backoffActive ? NUDGE_LIMITS.backoffInAppPerDay : NUDGE_LIMITS.inAppPerDay;
    if (inAppCountToday >= inAppLimit) return { created: false, reason: "inapp_limit" };
    try {
      await db.aiCoachReminder.create({
        data: {
          userId,
          type: this.mapType(candidate.code),
          title: candidate.code,
          body: candidate.code,
          status: "PENDING",
          scheduledAt: now,
          code: candidate.code,
          category: rule.category,
          channel: "IN_APP",
          priority: rule.priority,
          expiresAt: new Date(
            now.getTime() + rule.expiresAfterHours * 60 * 60 * 1000,
          ),
          deepLink: candidate.deepLink,
          dateKey,
          dedupeKey,
          metadata: { params: candidate.params, version: 1 },
        },
      });
    } catch (err: any) {
      if (err?.code === "P2002")
        return { created: false, reason: "duplicate_race" };
      throw err;
    }
    return { created: true, channel: "IN_APP", code: candidate.code };
  }

  private async pickCandidate(
    userId: string,
    now: Date,
    tz: string,
    user: any,
  ): Promise<NudgeCandidate | null> {
    const streak = await (await import("./streak.service")).default
      .getStatus(userId, now)
      .catch(() => null);
    if (!user.coachUseActivityData) return null;
    if (streak && streak.atRisk && streak.current >= 3 && !streak.todayDone)
      return {
        code: "STREAK_AT_RISK",
        params: { streak: streak.current },
        deepLink: NUDGE_CATALOG.STREAK_AT_RISK.deepLink,
      };
    const milestones = [3, 7, 14, 30, 60, 100];
    if (streak && streak.todayDone && milestones.includes(streak.current + 1))
      return {
        code: "STREAK_MILESTONE_NEAR",
        params: { streak: streak.current + 1 },
        deepLink: NUDGE_CATALOG.STREAK_MILESTONE_NEAR.deepLink,
      };
    const pendingQuest = await db.userQuest.findFirst({
      where: { userId, is_finished: false },
      select: { id: true },
    });
    if (pendingQuest)
      return {
        code: "QUEST_PENDING",
        params: {},
        deepLink: NUDGE_CATALOG.QUEST_PENDING.deepLink,
      };
    const insights = await coachInsightsService
      .getForUser(userId, now)
      .catch(() => [] as any[]);
    const inactive = insights.find((i: any) => i.code === "INACTIVE_N_DAYS");
    if (inactive) {
      const days = Number(inactive.params?.days ?? 0);
      return days >= 7
        ? {
            code: "COMEBACK",
            params: { days },
            deepLink: NUDGE_CATALOG.COMEBACK.deepLink,
          }
        : {
            code: "INACTIVE_N_DAYS",
            params: { days },
            deepLink: NUDGE_CATALOG.INACTIVE_N_DAYS.deepLink,
          };
    }
    const volDrop = insights.find((i: any) => i.code === "VOLUME_DROP");
    if (volDrop)
      return {
        code: "VOLUME_DROP",
        params: { percent: Number(volDrop.params?.percent ?? 0) },
        deepLink: NUDGE_CATALOG.VOLUME_DROP.deepLink,
      };
    const weekday = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      weekday: "short",
    }).format(now);
    const hour = getHourInTimezone(now, tz);
    if (
      (weekday === "Mon" && hour >= 7 && hour <= 11) ||
      (weekday === "Sun" && hour >= 17 && hour <= 20)
    )
      return {
        code: "WEEKLY_SUMMARY_READY",
        params: {},
        deepLink: NUDGE_CATALOG.WEEKLY_SUMMARY_READY.deepLink,
      };
    return null;
  }

  async getNextInApp(userId: string, now: Date = new Date()) {
    const user = await db.users.findUnique({
      where: { id: userId },
      select: { timezone: true, bubbleEnabled: true },
    });
    if (!user || user.bubbleEnabled === false) return null;
    const tz = user.timezone || "Asia/Jakarta";
    const recentPushCutoff = new Date(now.getTime() - 10 * 60 * 1000);
    const rows = await db.aiCoachReminder.findMany({
      where: {
        userId,
        status: { in: ["PENDING", "SENT"] },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        AND: [
          {
            OR: [
              { channel: "IN_APP" },
              { channel: "PUSH", sentAt: { gte: recentPushCutoff }, shownAt: null, openedAt: null, dismissedAt: null },
            ],
          },
        ],
      },
      orderBy: [{ priority: "desc" }, { scheduledAt: "desc" }],
      take: 10,
    });
    for (const row of rows) {
      const valid = await this.isStillRelevant(userId, row, now, tz);
      if (valid) return this.toNudgeView(row);
      await db.aiCoachReminder
        .update({ where: { id: row.id }, data: { status: "EXPIRED" } })
        .catch(() => undefined);
    }
    return null;
  }

  async isStillRelevant(
    userId: string,
    row: any,
    now: Date,
    _tz: string,
  ): Promise<boolean> {
    if (row.expiresAt && new Date(row.expiresAt) <= now) return false;
    if (!row.code) return row.status === "PENDING" || row.status === "SENT";
    if (row.code === "STREAK_AT_RISK") {
      const streak = await (await import("./streak.service")).default
        .getStatus(userId, now)
        .catch(() => null);
      if (!streak || streak.todayDone || !streak.atRisk) return false;
    }
    if (row.code === "QUEST_PENDING") {
      const pending = await db.userQuest.count({
        where: { userId, is_finished: false },
      });
      if (pending === 0) return false;
    }
    if (row.code === "INACTIVE_N_DAYS" || row.code === "COMEBACK") {
      const streak = await (await import("./streak.service")).default
        .getStatus(userId, now)
        .catch(() => null);
      if (streak?.todayDone) return false;
    }
    return true;
  }

  async recordEvent(
    userId: string,
    nudgeId: string,
    event: "shown" | "opened" | "dismissed" | "acted",
  ) {
    const row = await db.aiCoachReminder.findFirst({
      where: { id: nudgeId, userId },
    });
    if (!row) throw new Error("Nudge not found");
    const data: any = {};
    const now = new Date();
    if (event === "shown" && !row.shownAt) data.shownAt = now;
    if (event === "opened" && !row.openedAt) {
      data.openedAt = now;
      data.status = "READ";
    }
    if (event === "dismissed" && !row.dismissedAt) {
      data.dismissedAt = now;
      data.status = "DISMISSED";
    }
    if (event === "acted" && !row.actedAt) {
      data.actedAt = now;
      data.status = "READ";
    }
    if (Object.keys(data).length === 0) return this.toNudgeView(row);
    const updated = await db.aiCoachReminder.update({
      where: { id: nudgeId },
      data,
    });
    return this.toNudgeView(updated);
  }

  private toNudgeView(row: any) {
    const params =
      row.metadata &&
      typeof row.metadata === "object" &&
      (row.metadata as any).params
        ? (row.metadata as any).params
        : {};
    return {
      id: row.id,
      code: row.code,
      category: row.category,
      channel: row.channel,
      priority: row.priority,
      deepLink: row.deepLink,
      params,
      expiresAt: row.expiresAt,
      status: row.status,
    };
  }
  private mapType(code: NudgeCode) {
    if (code === "STREAK_AT_RISK" || code === "STREAK_MILESTONE_NEAR")
      return "streak_warning";
    if (code === "QUEST_PENDING") return "missed_quest";
    if (code === "WEEKLY_SUMMARY_READY") return "wellness_checkin";
    return "motivation";
  }
  private dedupeKey(userId: string, code: NudgeCode, dateKey: string) {
    return `${userId}:${code}:${dateKey}`;
  }

  private async pushCountInWindow(userId: string, now: Date, days: number) {
    const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return db.aiCoachReminder.count({
      where: { userId, channel: "PUSH", sentAt: { gte: since } },
    });
  }
  private async sendPush(
    userId: string,
    candidate: NudgeCandidate,
    category: string,
  ) {
    const locale = await this.getUserLocale(userId);
    const copy = this.renderPushCopy(locale, candidate);
    await this.pushSender.sendToUser(userId, {
      title: copy.title,
      body: copy.body,
      code: candidate.code,
      channelId: category === "workout" ? "coach" : category,
      data: { deepLink: candidate.deepLink, code: candidate.code },
    });
  }
  private async getUserLocale(userId: string): Promise<"en" | "id"> {
    const device = await db.pushDevice.findFirst({
      where: { userId, enabled: true },
      select: { locale: true },
    });
    return device?.locale === "id" ? "id" : "en";
  }
  private renderPushCopy(locale: "en" | "id", candidate: NudgeCandidate) {
    const p: any = candidate.params || {};
    const id = locale === "id";
    const streak = String(p.streak ?? "");
    const days = String(p.days ?? "");
    const map: Record<NudgeCode, { title: string; body: string }> = {
      STREAK_AT_RISK: {
        title: id ? "Streak kamu berisiko" : "Your streak is at risk",
        body: id
          ? "Streak " + streak + " hari. Selesaikan 1 aktivitas hari ini."
          : "Your " + streak + "-day streak is at risk. Do one activity today.",
      },
      STREAK_MILESTONE_NEAR: {
        title: id ? "Milestone streak dekat" : "Streak milestone ahead",
        body: id
          ? "Besok streak kamu bisa mencapai " + streak + " hari."
          : "You can hit a " + streak + "-day streak tomorrow.",
      },
      QUEST_PENDING: {
        title: id ? "Quest menunggu" : "Quests waiting",
        body: id
          ? "Ada quest yang belum selesai. Satu langkah kecil cukup."
          : "You have pending quests. One small step is enough.",
      },
      INACTIVE_N_DAYS: {
        title: id ? "Ayo mulai lagi" : "Let's get back to it",
        body: id
          ? "Sudah " + days + " hari tanpa latihan. Mulai ringan saja."
          : days + " days since your last workout. Start light.",
      },
      COMEBACK: {
        title: id ? "Selamat datang kembali" : "Welcome back",
        body: id
          ? "Tidak apa-apa istirahat. Siap mulai lagi pelan-pelan?"
          : "Breaks happen. Ready to ease back in?",
      },
      NEW_PR_CELEBRATE: {
        title: id ? "PR baru!" : "New PR!",
        body: id
          ? "Kamu baru mencetak personal record."
          : "You just hit a personal record.",
      },
      WEEKLY_SUMMARY_READY: {
        title: id ? "Ringkasan mingguan siap" : "Weekly summary ready",
        body: id ? "Lihat progres mingguanmu." : "See your weekly progress.",
      },
      VOLUME_DROP: {
        title: id ? "Tetap konsisten" : "Stay consistent",
        body: id
          ? "Volume latihanmu turun minggu ini. Sesi ringan tetap dihitung."
          : "Your volume dipped this week. A light session still counts.",
      },
    };
    return map[candidate.code];
  }
}

export default new NudgeEngineService();
