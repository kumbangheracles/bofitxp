import { NotificationPreferencesService } from "../services/notificationPreferences.service";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    users: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const users = mockedPrisma.users as unknown as {
  findUnique: jest.Mock;
  update: jest.Mock;
};

const allTrue = {
  pushEnabled: true,
  pushStreak: true,
  pushQuests: true,
  pushSummary: true,
  pushCoach: true,
  bubbleEnabled: true,
  mutedCoachCategories: [] as string[],
};

describe("NotificationPreferencesService", () => {
  const service = new NotificationPreferencesService();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("harus menganggap field kosong sebagai true (default)", async () => {
    users.findUnique.mockResolvedValue({
      pushEnabled: undefined,
      pushStreak: null,
      pushQuests: undefined,
      pushSummary: undefined,
      pushCoach: undefined,
      bubbleEnabled: undefined,
    });

    await expect(service.get("u1")).resolves.toEqual(allTrue);
  });

  it("harus mempertahankan nilai false yang tersimpan", async () => {
    users.findUnique.mockResolvedValue({
      ...allTrue,
      pushStreak: false,
      bubbleEnabled: false,
    });

    await expect(service.get("u1")).resolves.toEqual({
      ...allTrue,
      pushStreak: false,
      bubbleEnabled: false,
    });
  });

  it("harus melempar error saat user tidak ditemukan", async () => {
    users.findUnique.mockResolvedValue(null);

    await expect(service.get("missing")).rejects.toThrow("User not found");
  });

  it("harus hanya mengirim field boolean yang diubah", async () => {
    users.update.mockResolvedValue({ ...allTrue, pushStreak: false });

    const result = await service.update("u1", { pushStreak: false });

    expect(users.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { pushStreak: false },
      select: {
        pushEnabled: true,
        pushStreak: true,
        pushQuests: true,
        pushSummary: true,
        pushCoach: true,
        bubbleEnabled: true,
        mutedCoachCategories: true,
      },
    });
    expect(result.pushStreak).toBe(false);
  });

  it("harus menyimpan kategori coach yang dimute", async () => {
    users.update.mockResolvedValue({
      ...allTrue,
      mutedCoachCategories: ["coach"],
    });

    const result = await service.update("u1", {
      mutedCoachCategories: ["coach"],
    });

    expect(users.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { mutedCoachCategories: ["coach"] } }),
    );
    expect(result.mutedCoachCategories).toEqual(["coach"]);
  });
});
