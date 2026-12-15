import * as Device from "expo-device";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";
import i18n from "@/i18n";

export const NOTIFICATION_CHANNELS = [
  "streak",
  "quests",
  "summary",
  "coach",
] as const;

export type NotificationChannelId = (typeof NOTIFICATION_CHANNELS)[number];

// Expo Go (SDK 53+) tidak mendukung remote push di Android,
// dan import expo-notifications di sana langsung melempar error.
export const IS_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

type NotificationsModule = typeof import("expo-notifications");

let cached: NotificationsModule | null = null;

function getNotifications(): NotificationsModule | null {
  if (IS_EXPO_GO || Platform.OS === "web") {
    return null;
  }
  if (!cached) {
    try {
      cached = require("expo-notifications") as NotificationsModule;
    } catch (e) {
      console.warn("expo-notifications tidak bisa dimuat:", e);
      return null;
    }
  }
  return cached;
}

export function addPushTokenListener(listener: () => void) {
  const Notifications = getNotifications();
  if (!Notifications) {
    return { remove: () => {} };
  }
  return Notifications.addPushTokenListener(listener);
}

export function configureForegroundNotifications() {
  const Notifications = getNotifications();
  if (!Notifications) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

type NotificationResponse = import("expo-notifications").NotificationResponse;

export async function getLastNotificationResponse(): Promise<NotificationResponse | null> {
  const Notifications = getNotifications();
  if (!Notifications) return null;
  return Notifications.getLastNotificationResponseAsync();
}

export function addNotificationResponseListener(
  handler: (response: NotificationResponse) => void,
) {
  const Notifications = getNotifications();
  if (!Notifications) {
    return { remove: () => {} };
  }
  return Notifications.addNotificationResponseReceivedListener(handler);
}

export async function configureAndroidNotificationChannels() {
  const Notifications = getNotifications();
  if (!Notifications || Platform.OS !== "android") {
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
  const Notifications = getNotifications();
  if (!Notifications || !Device.isDevice) {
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

export function addNotificationReceivedListener(
  handler: (notification: import("expo-notifications").Notification) => void,
) {
  const Notifications = getNotifications();
  if (!Notifications) {
    return { remove: () => {} };
  }
  return Notifications.addNotificationReceivedListener(handler);
}

export type PushPermissionStatus = {
  granted: boolean;
  canAskAgain: boolean;
};

const UNSUPPORTED_PERMISSION: PushPermissionStatus = {
  granted: false,
  canAskAgain: false,
};

export async function getPushPermissions(): Promise<PushPermissionStatus> {
  const Notifications = getNotifications();
  if (!Notifications) return UNSUPPORTED_PERMISSION;
  try {
    const p = await Notifications.getPermissionsAsync();
    return { granted: p.granted, canAskAgain: p.canAskAgain };
  } catch (e) {
    console.warn("getPushPermissions failed:", e);
    return UNSUPPORTED_PERMISSION;
  }
}

export async function requestPushPermissions(): Promise<PushPermissionStatus> {
  const Notifications = getNotifications();
  if (!Notifications) return UNSUPPORTED_PERMISSION;
  try {
    const p = await Notifications.requestPermissionsAsync();
    return { granted: p.granted, canAskAgain: p.canAskAgain };
  } catch (e) {
    console.warn("requestPushPermissions failed:", e);
    return UNSUPPORTED_PERMISSION;
  }
}
