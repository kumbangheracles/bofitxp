export interface RegisterDTO {
  fullName: string;
  username: string;
  email: string;
  password: string;
  activationCode: string;

  confirmPassword: string;
}

export interface TDeviceInfo {
  deviceId: string;
  deviceName?: string;
  deviceBrand?: string;
  deviceModel?: string;
  deviceType?: string;
  deviceOS?: string;
  deviceOSVersion?: string;
  appVersion?: string;
  buildNumber?: string;
}

export const initialTRegister: RegisterDTO = {
  activationCode: "",
  confirmPassword: "",
  email: "",
  fullName: "",
  password: "",
  username: "",
};

interface TLogin {
  email: string;
  password: string;
}

export const TLogin: TLogin = {
  email: "",
  password: "",
};
