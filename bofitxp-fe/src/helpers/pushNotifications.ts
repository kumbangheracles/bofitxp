import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import i18n from "@/i18n";

export const NOTIFICATION_CHANNELS = [
  "streak",
  "quests",
  "summary",
  "coach",
] as const;

export type NotificationChannelId = (typeof NOTIFICATION_CHANNELS)[number];

export function configureForegroundNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function configureAndroidNotificationChannels() {
  if (Platform.OS !== "android") {
    return;
  }

  await Promise.all(
    NOTIFICATION_CHANNELS.map((channelId) =>
      Notifications.setNotificationChannelAsync(channelId, {
        name: i18n.t(`notifications.channels.${channelId}`),
        importance: Notifications.AndroidImportance.DEFAULT,
      }),
    ),
  );
}

function getExpoProjectId(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    undefined
  );
}

export async function getPushTokenIfPermitted(): Promise<string | null> {
  if (Platform.OS === "web" || !Device.isDevice) {
    return null;
  }

  const permissions = await Notifications.getPermissionsAsync();
  if (!permissions.granted) {
    return null;
  }

  const projectId = getExpoProjectId();
  if (!projectId) {
    console.warn(
      "Push token skipped: EAS projectId is not configured in app.json.",
    );
    return null;
  }

  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}
