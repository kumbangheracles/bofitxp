import { useEffect } from "react";
import * as Notifications from "expo-notifications";
import { useAuth } from "@/context/AuthContext";
import pushService from "@/services/push.service";
import { configureAndroidNotificationChannels } from "@/helpers/pushNotifications";

export function usePushRegistration() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    void configureAndroidNotificationChannels().catch(() => {});
    void pushService.registerDevice().catch(() => {});

    const subscription = Notifications.addPushTokenListener(() => {
      void pushService.registerDevice().catch(() => {});
    });

    return () => {
      subscription.remove();
    };
  }, [isAuthenticated]);
}
