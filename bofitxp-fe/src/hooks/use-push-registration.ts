import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import pushService from "@/services/push.service";
import {
  addPushTokenListener,
  configureAndroidNotificationChannels,
  getPushPermissions,
} from "@/helpers/pushNotifications";

export function usePushRegistration() {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    void configureAndroidNotificationChannels().catch(() => {});

    // Register only when permission is already granted (priming handled in Account).
    void (async () => {
      const perm = await getPushPermissions();
      if (perm?.granted) await pushService.registerDevice().catch(() => {});
    })();

    const subscription = addPushTokenListener(() => {
      void (async () => {
        const perm = await getPushPermissions();
        if (perm?.granted) await pushService.registerDevice().catch(() => {});
      })();
    });
    return () => subscription.remove();
  }, [isAuthenticated]);
}
