export type NudgeChannel = "IN_APP" | "PUSH";
export type NudgeCategory =
  | "streak"
  | "quests"
  | "summary"
  | "coach"
  | "workout";

export type NudgeCode =
  | "STREAK_AT_RISK"
  | "STREAK_MILESTONE_NEAR"
  | "QUEST_PENDING"
  | "INACTIVE_N_DAYS"
  | "COMEBACK"
  | "NEW_PR_CELEBRATE"
  | "WEEKLY_SUMMARY_READY"
  | "VOLUME_DROP";

export interface NudgeRule {
  code: NudgeCode;
  category: NudgeCategory;
  priority: number;
  cooldownHours: number;
  windowStartHour: number;
  windowEndHour: number;
  deepLink: string;
  expiresAfterHours: number;
  channels: NudgeChannel[];
}

export const NUDGE_CATALOG: Record<NudgeCode, NudgeRule> = {
  STREAK_AT_RISK: {
    code: "STREAK_AT_RISK",
    category: "streak",
    priority: 100,
    cooldownHours: 20,
    windowStartHour: 17,
    windowEndHour: 20,
    deepLink: "/private/workout/active",
    expiresAfterHours: 4,
    channels: ["IN_APP", "PUSH"],
  },
  STREAK_MILESTONE_NEAR: {
    code: "STREAK_MILESTONE_NEAR",
    category: "streak",
    priority: 80,
    cooldownHours: 24,
    windowStartHour: 8,
    windowEndHour: 20,
    deepLink: "/private/(tabs)/home",
    expiresAfterHours: 12,
    channels: ["IN_APP", "PUSH"],
  },
  QUEST_PENDING: {
    code: "QUEST_PENDING",
    category: "quests",
    priority: 70,
    cooldownHours: 20,
    windowStartHour: 8,
    windowEndHour: 20,
    deepLink: "/private/(tabs)/quests",
    expiresAfterHours: 8,
    channels: ["IN_APP", "PUSH"],
  },
  INACTIVE_N_DAYS: {
    code: "INACTIVE_N_DAYS",
    category: "coach",
    priority: 60,
    cooldownHours: 48,
    windowStartHour: 9,
    windowEndHour: 20,
    deepLink: "/private/(tabs)/exercise",
    expiresAfterHours: 24,
    channels: ["IN_APP", "PUSH"],
  },
  COMEBACK: {
    code: "COMEBACK",
    category: "coach",
    priority: 75,
    cooldownHours: 168,
    windowStartHour: 9,
    windowEndHour: 20,
    deepLink: "/private/(tabs)/exercise",
    expiresAfterHours: 48,
    channels: ["IN_APP", "PUSH"],
  },
  NEW_PR_CELEBRATE: {
    code: "NEW_PR_CELEBRATE",
    category: "workout",
    priority: 120,
    cooldownHours: 0,
    windowStartHour: 0,
    windowEndHour: 23,
    deepLink: "/private/workout/summary",
    expiresAfterHours: 2,
    channels: ["IN_APP"],
  },
  WEEKLY_SUMMARY_READY: {
    code: "WEEKLY_SUMMARY_READY",
    category: "summary",
    priority: 65,
    cooldownHours: 24,
    windowStartHour: 8,
    windowEndHour: 20,
    deepLink: "/private/summary/weekly",
    expiresAfterHours: 36,
    channels: ["IN_APP", "PUSH"],
  },
  VOLUME_DROP: {
    code: "VOLUME_DROP",
    category: "coach",
    priority: 55,
    cooldownHours: 72,
    windowStartHour: 9,
    windowEndHour: 20,
    deepLink: "/private/(tabs)/exercise",
    expiresAfterHours: 48,
    channels: ["IN_APP", "PUSH"],
  },
};

export const NUDGE_LIMITS = {
  pushPerDay: 1,
  inAppPerDay: 3,
  inAppPerSession: 1,
  quietStartHour: 21,
  quietEndHour: 7,
  recentOpenMinutes: 30,
  backoffDismissals: 3,
  backoffDays: 7,
  backoffPushPerDays: 3,
  backoffInAppPerDay: 1,
} as const;
