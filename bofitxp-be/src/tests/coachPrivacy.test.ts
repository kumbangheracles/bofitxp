import { CoachPrivacyService } from "../services/coachPrivacy.service";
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
const mockUsersFindUnique = mockedPrisma.users.findUnique as jest.Mock;
const mockUsersUpdate = mockedPrisma.users.update as jest.Mock;

describe("CoachPrivacyService", () => {
  const service = new CoachPrivacyService();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("harus mengembalikan true bila user belum punya field", async () => {
    mockUsersFindUnique.mockResolvedValue({ coachUseActivityData: undefined });

    await expect(service.get("u1")).resolves.toEqual({
      useActivityData: true,
    });
  });

  it("harus mengembalikan false bila user menonaktifkan", async () => {
    mockUsersFindUnique.mockResolvedValue({ coachUseActivityData: false });

    await expect(service.get("u1")).resolves.toEqual({
      useActivityData: false,
    });
  });

  it("harus melempar error saat user tidak ditemukan", async () => {
    mockUsersFindUnique.mockResolvedValue(null);

    await expect(service.get("missing")).rejects.toThrow("User not found");
  });

  it("harus menyimpan preferensi baru", async () => {
    mockUsersUpdate.mockResolvedValue({ coachUseActivityData: false });

    const result = await service.update("u1", false);

    expect(mockUsersUpdate).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { coachUseActivityData: false },
      select: { coachUseActivityData: true },
    });
    expect(result).toEqual({ useActivityData: false });
  });
});
