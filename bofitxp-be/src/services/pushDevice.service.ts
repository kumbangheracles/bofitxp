import prisma from "../utils/prisma";
import { PushDevice } from "../generated/prisma/client";

export interface RegisterPushDeviceInput {
  deviceId: string;
  expoPushToken: string;
  platform: string;
  locale?: string;
  timezone?: string;
}

export interface PushDeviceView {
  deviceId: string;
  platform: string;
  locale: string;
  timezone: string;
  enabled: boolean;
  lastSeenAt: Date;
}

const DEFAULT_LOCALE = "en";
const DEFAULT_TIMEZONE = "Asia/Jakarta";

function toView(device: PushDevice): PushDeviceView {
  return {
    deviceId: device.deviceId,
    platform: device.platform,
    locale: device.locale,
    timezone: device.timezone,
    enabled: device.enabled,
    lastSeenAt: device.lastSeenAt,
  };
}

export class PushDeviceService {
  async register(
    userId: string,
    input: RegisterPushDeviceInput,
  ): Promise<PushDeviceView> {
    const locale = input.locale || DEFAULT_LOCALE;
    const timezone = input.timezone || DEFAULT_TIMEZONE;

    // A token belongs to a physical device. If another account was previously
    // registered with it (e.g. user switch without logout), drop that binding so
    // the new account owns the token.
    const existing = await prisma.pushDevice.findUnique({
      where: { expoPushToken: input.expoPushToken },
    });

    if (
      existing &&
      (existing.userId !== userId || existing.deviceId !== input.deviceId)
    ) {
      await prisma.pushDevice.delete({ where: { id: existing.id } });
    }

    const device = await prisma.pushDevice.upsert({
      where: {
        userId_deviceId: { userId, deviceId: input.deviceId },
      },
      create: {
        userId,
        deviceId: input.deviceId,
        expoPushToken: input.expoPushToken,
        platform: input.platform,
        locale,
        timezone,
        enabled: true,
        lastSeenAt: new Date(),
      },
      update: {
        expoPushToken: input.expoPushToken,
        platform: input.platform,
        locale,
        timezone,
        enabled: true,
        lastSeenAt: new Date(),
      },
    });

    return toView(device);
  }

  async unregister(userId: string, deviceId: string): Promise<void> {
    await prisma.pushDevice.updateMany({
      where: { userId, deviceId },
      data: { enabled: false },
    });
  }

  async listActive(userId: string): Promise<PushDevice[]> {
    return prisma.pushDevice.findMany({
      where: { userId, enabled: true },
    });
  }

  async disableByToken(expoPushToken: string): Promise<void> {
    await prisma.pushDevice.updateMany({
      where: { expoPushToken },
      data: { enabled: false },
    });
  }
}

export default new PushDeviceService();
