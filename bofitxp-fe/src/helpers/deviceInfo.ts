import DeviceInfo from "react-native-device-info";

const deviceInfo = {
  deviceId: await DeviceInfo.getUniqueId(),
  deviceName: await DeviceInfo.getDeviceName(),
  deviceBrand: DeviceInfo.getBrand(),
  deviceModel: DeviceInfo.getModel(),
  deviceType: DeviceInfo.getDeviceType(),
  deviceOS: DeviceInfo.getSystemName(),
  deviceOSVersion: DeviceInfo.getSystemVersion(),
  appVersion: DeviceInfo.getVersion(),
  buildNumber: DeviceInfo.getBuildNumber(),
};

export { deviceInfo };
