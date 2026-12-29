import subscriptionService from "../services/subscription.service";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    $transaction: jest.fn(),
    users: {
      findUnique: jest.fn(),
    },
    subscription: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const mockFindMany = mockedPrisma.subscription.findMany as jest.Mock;
const mockFindUnique = mockedPrisma.subscription.findUnique as jest.Mock;
const mockCreate = mockedPrisma.subscription.create as jest.Mock;
const mockUpdate = mockedPrisma.subscription.update as jest.Mock;
const mockDelete = mockedPrisma.subscription.delete as jest.Mock;
const mockTransaction = mockedPrisma.$transaction as jest.Mock;
const mockUsersFindUnique = mockedPrisma.users.findUnique as jest.Mock;

describe("SubscriptionService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("mengembalikan list dengan pagination, search user, dan filter source/status", async () => {
    const rows = [
      {
        id: "sub1",
        userId: "64a000000000000000000001",
        source: "GOOGLE_PLAY",
        user: { id: "64a000000000000000000001", fullName: "Budi" },
      },
    ];
    mockFindMany.mockReturnValue("findManyQuery");
    mockTransaction.mockResolvedValue([rows, 12]);

    const result = await subscriptionService.getAll({
      page: 2,
      limit: 10,
      search: " budi ",
      source: "GOOGLE_PLAY",
      status: "active",
    });

    expect(mockTransaction).toHaveBeenCalledTimes(1);
    const callArgs = mockFindMany.mock.calls[0][0];
    expect(callArgs.skip).toBe(10);
    expect(callArgs.take).toBe(10);
    expect(callArgs.where.source).toBe("GOOGLE_PLAY");
    expect(callArgs.where.startsAt).toBeDefined();
    expect(callArgs.where.expiresAt.gt).toBeInstanceOf(Date);
    expect(callArgs.where.OR).toHaveLength(3);

    expect(result.results).toEqual(rows);
    expect(result.pagination).toEqual({
      current: 2,
      limit: 10,
      total: 12,
      totalPages: 2,
    });
  });

  it("membuat subscription baru dengan default source ADMIN_GRANT", async () => {
    mockUsersFindUnique.mockResolvedValue({ id: "u1" });
    mockCreate.mockResolvedValue({ id: "s1", userId: "u1" });

    const expiresAt = new Date(Date.now() + 30 * 86_400_000);
    const result = await subscriptionService.create({
      userId: "64a000000000000000000001",
      expiresAt,
    });

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: "ADMIN_GRANT",
          expiresAt,
        }),
      }),
    );
    expect(result).toEqual({ subscription: { id: "s1", userId: "u1" } });
  });

  it("menolak create bila user tidak ada", async () => {
    mockUsersFindUnique.mockResolvedValue(null);

    await expect(
      subscriptionService.create({
        userId: "64a000000000000000000001",
        expiresAt: new Date(Date.now() + 86_400_000),
      }),
    ).rejects.toThrow("User not found");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("menolak create bila expiresAt tidak setelah startsAt", async () => {
    mockUsersFindUnique.mockResolvedValue({ id: "u1" });

    await expect(
      subscriptionService.create({
        userId: "64a000000000000000000001",
        startsAt: new Date("2026-12-10T00:00:00Z"),
        expiresAt: new Date("2026-12-05T00:00:00Z"),
      }),
    ).rejects.toThrow("expiresAt must be after startsAt");
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("update subscription dan melempar error bila tidak ditemukan", async () => {
    mockFindUnique.mockResolvedValueOnce({
      id: "s1",
      startsAt: new Date("2026-12-01T00:00:00Z"),
      expiresAt: new Date("2026-12-31T00:00:00Z"),
    });
    mockUpdate.mockResolvedValue({ id: "s1", source: "APP_STORE" });

    const updated = await subscriptionService.update("s1", {
      source: "APP_STORE",
    });
    expect(updated).toEqual({ subscription: { id: "s1", source: "APP_STORE" } });

    mockFindUnique.mockResolvedValueOnce(null);
    await expect(
      subscriptionService.remove("missing"),
    ).rejects.toThrow("Subscription not found");
  });

  it("menghapus subscription yang ada", async () => {
    mockFindUnique.mockResolvedValue({ id: "s1" });
    mockDelete.mockResolvedValue({ id: "s1" });

    const result = await subscriptionService.remove("s1");
    expect(mockDelete).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "s1" } }),
    );
    expect(result).toEqual({ subscription: { id: "s1" } });
  });
});
