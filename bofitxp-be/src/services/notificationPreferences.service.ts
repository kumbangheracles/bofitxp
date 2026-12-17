import prisma from "../utils/prisma";

export interface NotificationPreferences {
  pushEnabled: boolean;
  pushStreak: boolean;
  pushQuests: boolean;
  pushSummary: boolean;
  pushCoach: boolean;
  bubbleEnabled: boolean;
  mutedCoachCategories: string[];
}

export type NotificationPreferencesPatch = Partial<NotificationPreferences>;

export const NOTIFICATION_PREFERENCE_KEYS = [
  "pushEnabled",
  "pushStreak",
  "pushQuests",
  "pushSummary",
  "pushCoach",
  "bubbleEnabled",
  "mutedCoachCategories",
] as const;

const preferenceSelect = {
  pushEnabled: true,
  pushStreak: true,
  pushQuests: true,
  pushSummary: true,
  pushCoach: true,
  bubbleEnabled: true,
  mutedCoachCategories: true,
} as const;

type PreferenceRow = {
  pushEnabled?: boolean | null;
  pushStreak?: boolean | null;
  pushQuests?: boolean | null;
  pushSummary?: boolean | null;
  pushCoach?: boolean | null;
  bubbleEnabled?: boolean | null;
  mutedCoachCategories?: string[] | null;
};

function toState(row: PreferenceRow): NotificationPreferences {
  return {
    pushEnabled: row.pushEnabled !== false,
    pushStreak: row.pushStreak !== false,
    pushQuests: row.pushQuests !== false,
    pushSummary: row.pushSummary !== false,
    pushCoach: row.pushCoach !== false,
    bubbleEnabled: row.bubbleEnabled !== false,
    mutedCoachCategories: row.mutedCoachCategories ?? [],
  };
}

function toData(patch: NotificationPreferencesPatch) {
  const data: Record<string, unknown> = {};
  for (const key of NOTIFICATION_PREFERENCE_KEYS) {
    if (key === "mutedCoachCategories") {
      const value = patch[key];
      if (Array.isArray(value)) data[key] = value;
      continue;
    }
    const value = patch[key];
    if (typeof value === "boolean") data[key] = value;
  }
  return data as NotificationPreferencesPatch;
}

export class NotificationPreferencesService {
  async get(userId: string): Promise<NotificationPreferences> {
    const row = await prisma.users.findUnique({
      where: { id: userId },
      select: preferenceSelect,
    });

    if (!row) throw new Error("User not found");

    return toState(row);
  }

  async update(
    userId: string,
    patch: NotificationPreferencesPatch,
  ): Promise<NotificationPreferences> {
    const row = await prisma.users.update({
      where: { id: userId },
      data: toData(patch),
      select: preferenceSelect,
    });

    return toState(row);
  }
}

export default new NotificationPreferencesService();
