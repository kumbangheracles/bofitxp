import prisma from "../utils/prisma";

export interface NotificationPreferences {
  pushEnabled: boolean;
  pushStreak: boolean;
  pushQuests: boolean;
  pushSummary: boolean;
  pushCoach: boolean;
  bubbleEnabled: boolean;
}

export type NotificationPreferencesPatch = Partial<NotificationPreferences>;

export const NOTIFICATION_PREFERENCE_KEYS = [
  "pushEnabled",
  "pushStreak",
  "pushQuests",
  "pushSummary",
  "pushCoach",
  "bubbleEnabled",
] as const;

const preferenceSelect = {
  pushEnabled: true,
  pushStreak: true,
  pushQuests: true,
  pushSummary: true,
  pushCoach: true,
  bubbleEnabled: true,
} as const;

type PreferenceRow = {
  pushEnabled?: boolean | null;
  pushStreak?: boolean | null;
  pushQuests?: boolean | null;
  pushSummary?: boolean | null;
  pushCoach?: boolean | null;
  bubbleEnabled?: boolean | null;
};

function toState(row: PreferenceRow): NotificationPreferences {
  return {
    pushEnabled: row.pushEnabled !== false,
    pushStreak: row.pushStreak !== false,
    pushQuests: row.pushQuests !== false,
    pushSummary: row.pushSummary !== false,
    pushCoach: row.pushCoach !== false,
    bubbleEnabled: row.bubbleEnabled !== false,
  };
}

function toData(patch: NotificationPreferencesPatch) {
  const data: NotificationPreferencesPatch = {};
  for (const key of NOTIFICATION_PREFERENCE_KEYS) {
    if (typeof patch[key] === "boolean") {
      data[key] = patch[key];
    }
  }
  return data;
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
