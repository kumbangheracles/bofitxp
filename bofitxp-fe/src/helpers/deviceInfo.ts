import * as Device from "expo-device";
import * as Application from "expo-application";
import { Platform } from "react-native";

export async function getDeviceInfo() {
  const deviceId =
    Platform.OS === "android"
      ? Application.getAndroidId()
      : await Application.getIosIdForVendorAsync();
  return {
    deviceId,
    deviceName: Device.deviceName ?? "unknown",
    deviceBrand: Device.brand ?? "unknown",
    deviceModel: Device.modelName ?? "unknown",
    deviceType: Device.DeviceType[Device.deviceType ?? 0] ?? "unknown",
    deviceOS: Platform.OS,
    deviceOSVersion: Device.osVersion ?? "unknown",
    appVersion: Application.nativeApplicationVersion ?? "unknown",
    buildNumber: Application.nativeBuildVersion ?? "unknown",
  };
}
