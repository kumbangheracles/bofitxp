const mockUsersFindMany = jest.fn();
const mockReminderFindFirst = jest.fn();
const mockReminderCreate = jest.fn();
const mockSessionFindFirst = jest.fn();
const mockGetStatus = jest.fn();

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    users: { findMany: (...args: unknown[]) => mockUsersFindMany(...args) },
    aiCoachReminder: {
      findFirst: (...args: unknown[]) => mockReminderFindFirst(...args),
      create: (...args: unknown[]) => mockReminderCreate(...args),
    },
    aiCoachSession: {
      findFirst: (...args: unknown[]) => mockSessionFindFirst(...args),
    },
  },
}));

jest.mock("../services/streak.service", () => ({
  __esModule: true,
  default: { getStatus: (...args: unknown[]) => mockGetStatus(...args) },
  StreakService: class {},
}));

import { AiCoachService } from "../services/aiCoach.service";

describe("AiCoachService.processStreakWarnings reminder deduplication", () => {
  beforeEach(() => {
    mockUsersFindMany.mockResolvedValue([{ id: "u1", fullName: "Budi" }]);
    mockSessionFindFirst.mockResolvedValue(null);
    mockReminderCreate.mockResolvedValue({ id: "r1", type: "streak_warning" });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("creates exactly one streak warning per day", async () => {
    mockGetStatus.mockResolvedValue({
      current: 4,
      freezes: 1,
      atRisk: true,
    });
    mockReminderFindFirst.mockResolvedValue(null);

    const service = new AiCoachService();
    const results = await service.processStreakWarnings();

    expect(results).toHaveLength(1);
    expect(mockReminderCreate).toHaveBeenCalledTimes(1);
    expect(mockReminderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: "streak_warning" }),
      }),
    );
  });

  it("does not duplicate an existing reminder on the same day", async () => {
    mockGetStatus.mockResolvedValue({
      current: 4,
      freezes: 1,
      atRisk: true,
    });
    mockReminderFindFirst.mockResolvedValue({ id: "existing" });

    const service = new AiCoachService();
    const results = await service.processStreakWarnings();

    expect(results).toHaveLength(0);
    expect(mockReminderCreate).not.toHaveBeenCalled();
  });

  it("skips users whose streak is not at risk", async () => {
    mockGetStatus.mockResolvedValue({
      current: 4,
      freezes: 1,
      atRisk: false,
    });

    const service = new AiCoachService();
    const results = await service.processStreakWarnings();

    expect(results).toHaveLength(0);
    expect(mockReminderFindFirst).not.toHaveBeenCalled();
    expect(mockReminderCreate).not.toHaveBeenCalled();
  });
});
