import { TDeviceInfo } from "@/types/user.type";
import { UAParser } from "ua-parser-js";

const DEVICE_ID_KEY = "device_id";

// Web nggak punya unique ID bawaan, jadi generate sendiri & simpan
const getDeviceId = (): string => {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
};

export const getDeviceInfo = (): TDeviceInfo => {
  const { browser, os, device } = new UAParser().getResult();

  return {
    deviceId: getDeviceId(),
    deviceName: `${browser.name ?? "Unknown"} on ${os.name ?? "Unknown"}`,
    deviceBrand: device.vendor ?? "Unknown",
    deviceModel: device.model ?? "Unknown",
    deviceType: device.type ?? "desktop", // UAParser kosongin type buat desktop
    deviceOS: os.name ?? "Unknown",
    deviceOSVersion: os.version ?? "Unknown",
    appVersion: import.meta.env.VITE_APP_VERSION ?? "1.0.0", // CRA: process.env.REACT_APP_VERSION
    buildNumber: import.meta.env.VITE_BUILD_NUMBER ?? "1",
  };
};
