import { useEffect } from "react";
import { router } from "expo-router";
import {
  addNotificationResponseListener,
  getLastNotificationResponse,
} from "@/helpers/pushNotifications";

const ALLOWED_DEEP_LINKS = new Set([
  "/private/(tabs)/home",
  "/private/(tabs)/quests",
  "/private/(tabs)/exercise",
  "/private/(tabs)/account",
  "/private/workout/active",
  "/private/summary/weekly",
  "/private/ai-coach",
]);

function routeFromData(data: Record<string, unknown> | undefined) {
  const deepLink = typeof data?.deepLink === "string" ? data.deepLink : null;
  if (!deepLink) return;
  const path = deepLink.split("?")[0];
  if (!ALLOWED_DEEP_LINKS.has(path)) return;
  router.push(deepLink as never);
}

export function useNotificationDeepLink() {
  useEffect(() => {
    let mounted = true;

    void getLastNotificationResponse()
      .then((response) => {
        if (!mounted || !response) return;
        routeFromData(
          response.notification.request.content.data as Record<string, unknown>,
        );
      })
      .catch(() => {});

    const sub = addNotificationResponseListener((response) => {
      routeFromData(
        response.notification.request.content.data as Record<string, unknown>,
      );
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);
}
