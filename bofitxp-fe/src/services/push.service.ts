import { Platform } from "react-native";
import instance from "@/utils/axios/instance";
import { getDeviceInfo } from "@/helpers/deviceInfo";
import { getPushTokenIfPermitted } from "@/helpers/pushNotifications";
import i18n from "@/i18n";

function getTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";
}

export class PushService {
  async registerDevice() {
    const expoPushToken = await getPushTokenIfPermitted();
    if (!expoPushToken) {
      return null;
    }

    const device = await getDeviceInfo();
    if (!device.deviceId) {
      return null;
    }

    const result = await instance.put("/push/devices", {
      deviceId: device.deviceId,
      expoPushToken,
      platform: Platform.OS,
      locale: i18n.language === "en" ? "en" : "id",
      timezone: getTimezone(),
    });

    return result.data?.data ?? null;
  }

  async unregisterDevice() {
    try {
      const device = await getDeviceInfo();
      if (!device.deviceId) {
        return;
      }

      await instance.delete(`/push/devices/${device.deviceId}`);
    } catch {
      // Best effort: logout must succeed even when the server is unreachable.
    }
  }
}

export default new PushService();
