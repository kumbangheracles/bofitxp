import { PushDeviceService } from "../services/pushDevice.service";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    pushDevice: {
      findUnique: jest.fn(),
      delete: jest.fn(),
      upsert: jest.fn(),
      updateMany: jest.fn(),
      findMany: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const pushDevice = mockedPrisma.pushDevice as unknown as {
  findUnique: jest.Mock;
  delete: jest.Mock;
  upsert: jest.Mock;
  updateMany: jest.Mock;
  findMany: jest.Mock;
};

const deviceRow = {
  id: "pd1",
  userId: "u1",
  deviceId: "d1",
  expoPushToken: "ExponentPushToken[abc]",
  platform: "android",
  locale: "id",
  timezone: "Asia/Jakarta",
  enabled: true,
  lastSeenAt: new Date("2026-01-01T00:00:00.000Z"),
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

describe("PushDeviceService", () => {
  const service = new PushDeviceService();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("harus menghapus token milik user lain sebelum upsert", async () => {
    pushDevice.findUnique.mockResolvedValue({
      ...deviceRow,
      userId: "other",
    });
    pushDevice.upsert.mockResolvedValue(deviceRow);

    const result = await service.register("u1", {
      deviceId: "d1",
      expoPushToken: "ExponentPushToken[abc]",
      platform: "android",
      locale: "id",
      timezone: "Asia/Jakarta",
    });

    expect(pushDevice.delete).toHaveBeenCalledWith({ where: { id: "pd1" } });
    expect(pushDevice.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_deviceId: { userId: "u1", deviceId: "d1" } },
        create: expect.objectContaining({
          userId: "u1",
          expoPushToken: "ExponentPushToken[abc]",
          enabled: true,
        }),
      }),
    );
    expect(result).toEqual({
      deviceId: "d1",
      platform: "android",
      locale: "id",
      timezone: "Asia/Jakarta",
      enabled: true,
      lastSeenAt: deviceRow.lastSeenAt,
    });
  });

  it("harus memakai default locale/timezone saat tidak dikirim", async () => {
    pushDevice.findUnique.mockResolvedValue(null);
    pushDevice.upsert.mockResolvedValue(deviceRow);

    await service.register("u1", {
      deviceId: "d1",
      expoPushToken: "ExponentPushToken[abc]",
      platform: "android",
    });

    expect(pushDevice.delete).not.toHaveBeenCalled();
    expect(pushDevice.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          locale: "en",
          timezone: "Asia/Jakarta",
        }),
      }),
    );
  });

  it("harus menonaktifkan token saat unregister", async () => {
    pushDevice.updateMany.mockResolvedValue({ count: 1 });

    await service.unregister("u1", "d1");

    expect(pushDevice.updateMany).toHaveBeenCalledWith({
      where: { userId: "u1", deviceId: "d1" },
      data: { enabled: false },
    });
  });

  it("harus menonaktifkan semua baris dengan token yang sama", async () => {
    pushDevice.updateMany.mockResolvedValue({ count: 2 });

    await service.disableByToken("ExponentPushToken[abc]");

    expect(pushDevice.updateMany).toHaveBeenCalledWith({
      where: { expoPushToken: "ExponentPushToken[abc]" },
      data: { enabled: false },
    });
  });
});
