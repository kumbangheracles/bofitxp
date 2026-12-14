jest.mock("expo-server-sdk", () => {
  class FakeExpo {
    static isExpoPushToken(token: unknown) {
      return (
        typeof token === "string" &&
        token.startsWith("ExponentPushToken[") &&
        token.endsWith("]")
      );
    }
  }

  return { __esModule: true, Expo: FakeExpo };
});

import {
  PushSenderClient,
  PushSenderService,
} from "../services/pushSender.service";
import { PushDeviceService } from "../services/pushDevice.service";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    pushTicket: {
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const pushTicket = mockedPrisma.pushTicket as unknown as {
  create: jest.Mock;
  update: jest.Mock;
  findMany: jest.Mock;
};

const validToken = "ExponentPushToken[valid]";
const secondToken = "ExponentPushToken[second]";

const makeClient = (): PushSenderClient => ({
  chunkPushNotifications: (messages) => [messages],
  sendPushNotificationsAsync: jest.fn(),
  chunkPushNotificationReceiptIds: (ids) => [ids],
  getPushNotificationReceiptsAsync: jest.fn(),
});

const makeDevices = () =>
  ({
    listActive: jest.fn(),
    disableByToken: jest.fn(),
  }) as unknown as PushDeviceService & {
    listActive: jest.Mock;
    disableByToken: jest.Mock;
  };

describe("PushSenderService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("harus melewati token tidak valid dan menyimpan ticket yang sukses", async () => {
    const client = makeClient();
    const devices = makeDevices();
    (client.sendPushNotificationsAsync as jest.Mock).mockResolvedValue([
      { status: "ok", id: "ticket-1" },
    ]);

    const service = new PushSenderService(client, devices);
    const result = await service.sendToDevices(
      [
        {
          userId: "u1",
          deviceId: "d1",
          expoPushToken: validToken,
        },
        {
          userId: "u1",
          deviceId: "d2",
          expoPushToken: "not-a-token",
        },
      ],
      { title: "Hi", body: "There", code: "STREAK_AT_RISK" },
    );

    expect(result).toEqual({ sent: 1, failed: 0, skipped: 1 });
    expect(pushTicket.create).toHaveBeenCalledWith({
      data: {
        userId: "u1",
        deviceId: "d1",
        expoPushToken: validToken,
        ticketId: "ticket-1",
        status: "ok",
        code: "STREAK_AT_RISK",
      },
    });
  });

  it("harus menonaktifkan token saat ticket DeviceNotRegistered", async () => {
    const client = makeClient();
    const devices = makeDevices();
    (client.sendPushNotificationsAsync as jest.Mock).mockResolvedValue([
      {
        status: "error",
        message: "not registered",
        details: { error: "DeviceNotRegistered" },
      },
    ]);

    const service = new PushSenderService(client, devices);
    const result = await service.sendToDevices(
      [{ userId: "u1", deviceId: "d1", expoPushToken: validToken }],
      { title: "Hi", body: "There" },
    );

    expect(result).toEqual({ sent: 0, failed: 1, skipped: 0 });
    expect(devices.disableByToken).toHaveBeenCalledWith(validToken);
    expect(pushTicket.create).not.toHaveBeenCalled();
  });

  it("harus mengirim ke device aktif milik user", async () => {
    const client = makeClient();
    const devices = makeDevices();
    devices.listActive.mockResolvedValue([
      { userId: "u1", deviceId: "d1", expoPushToken: validToken },
    ]);
    (client.sendPushNotificationsAsync as jest.Mock).mockResolvedValue([
      { status: "ok", id: "ticket-2" },
    ]);

    const service = new PushSenderService(client, devices);
    const result = await service.sendToUser("u1", {
      title: "Hi",
      body: "There",
    });

    expect(devices.listActive).toHaveBeenCalledWith("u1");
    expect(result.sent).toBe(1);
  });

  it("harus menonaktifkan token saat receipt DeviceNotRegistered", async () => {
    const client = makeClient();
    const devices = makeDevices();
    pushTicket.findMany.mockResolvedValue([
      {
        ticketId: "ticket-3",
        expoPushToken: secondToken,
      },
    ]);
    (client.getPushNotificationReceiptsAsync as jest.Mock).mockResolvedValue({
      "ticket-3": {
        status: "error",
        message: "not registered",
        details: { error: "DeviceNotRegistered" },
      },
    });

    const service = new PushSenderService(client, devices);
    const result = await service.processReceipts();

    expect(pushTicket.update).toHaveBeenCalledWith({
      where: { ticketId: "ticket-3" },
      data: {
        status: "error",
        errorCode: "DeviceNotRegistered",
        checkedAt: expect.any(Date),
      },
    });
    expect(devices.disableByToken).toHaveBeenCalledWith(secondToken);
    expect(result).toEqual({ checked: 1, failed: 1, disabledTokens: 1 });
  });

  it("harus menandai receipt sukses sebagai sudah dicek", async () => {
    const client = makeClient();
    const devices = makeDevices();
    pushTicket.findMany.mockResolvedValue([
      { ticketId: "ticket-4", expoPushToken: validToken },
    ]);
    (client.getPushNotificationReceiptsAsync as jest.Mock).mockResolvedValue({
      "ticket-4": { status: "ok" },
    });

    const service = new PushSenderService(client, devices);
    const result = await service.processReceipts();

    expect(pushTicket.update).toHaveBeenCalledWith({
      where: { ticketId: "ticket-4" },
      data: { checkedAt: expect.any(Date) },
    });
    expect(result).toEqual({ checked: 1, failed: 0, disabledTokens: 0 });
  });
});
