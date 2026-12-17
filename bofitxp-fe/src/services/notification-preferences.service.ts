import instance from "@/utils/axios/instance";

export type NotificationPreferences = {
  pushEnabled: boolean;
  pushStreak: boolean;
  pushQuests: boolean;
  pushSummary: boolean;
  pushCoach: boolean;
  bubbleEnabled: boolean;
  mutedCoachCategories: string[];
};

export type NotificationPreferencesPatch = Partial<NotificationPreferences>;

export class NotificationPreferencesService {
  async get(): Promise<NotificationPreferences> {
    const result = await instance.get("/ai-coach/notification-preferences");
    return result.data.data as NotificationPreferences;
  }

  async update(patch: NotificationPreferencesPatch): Promise<NotificationPreferences> {
    const result = await instance.patch("/ai-coach/notification-preferences", patch);
    return result.data.data as NotificationPreferences;
  }
}

export default new NotificationPreferencesService();
