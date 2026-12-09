const mockFindUnique = jest.fn();
const mockWorkoutFindMany = jest.fn();
const mockQuestFindMany = jest.fn();

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    users: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
    workoutSession: {
      findMany: (...args: unknown[]) => mockWorkoutFindMany(...args),
    },
    userQuest: {
      findMany: (...args: unknown[]) => mockQuestFindMany(...args),
    },
  },
}));

import streakService from "../services/streak.service";

const baseUser = {
  streak: 5,
  longestStreak: 8,
  lastActiveDate: "2026-12-08",
  streakFreezes: 0,
  timezone: "Asia/Jakarta",
};

describe("StreakService.getStatus effective streak", () => {
  beforeEach(() => {
    mockWorkoutFindMany.mockResolvedValue([]);
    mockQuestFindMany.mockResolvedValue([]);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("keeps the streak when the last activity was yesterday", async () => {
    mockFindUnique.mockResolvedValue(baseUser);

    const status = await streakService.getStatus(
      "u1",
      new Date("2026-12-09T05:00:00Z"),
    );

    expect(status.current).toBe(5);
    expect(status.todayDone).toBe(false);
    expect(status.atRisk).toBe(true);
  });

  it("does not expose a stale streak once it has expired", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseUser,
      streak: 9,
      lastActiveDate: "2026-12-01",
    });

    const status = await streakService.getStatus(
      "u1",
      new Date("2026-12-09T05:00:00Z"),
    );

    expect(status.current).toBe(0);
    expect(status.atRisk).toBe(false);
    expect(status.longest).toBe(8);
  });

  it("keeps the streak protected when a freeze covers the missed day", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseUser,
      lastActiveDate: "2026-12-07",
      streakFreezes: 1,
    });

    const status = await streakService.getStatus(
      "u1",
      new Date("2026-12-09T05:00:00Z"),
    );

    expect(status.current).toBe(5);
    expect(status.freezes).toBe(1);
  });

  it("is satisfied and not at risk when today is already done", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseUser,
      lastActiveDate: "2026-12-09",
    });

    const status = await streakService.getStatus(
      "u1",
      new Date("2026-12-09T05:00:00Z"),
    );

    expect(status.current).toBe(5);
    expect(status.todayDone).toBe(true);
    expect(status.atRisk).toBe(false);
  });

  it("treats users with no activity yet as a zero streak", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseUser,
      streak: 0,
      lastActiveDate: null,
    });

    const status = await streakService.getStatus(
      "u1",
      new Date("2026-12-09T05:00:00Z"),
    );

    expect(status.current).toBe(0);
    expect(status.todayDone).toBe(false);
    expect(status.atRisk).toBe(false);
  });

  it("counts the local day across the UTC midnight boundary", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseUser,
      lastActiveDate: "2026-12-09",
    });

    const status = await streakService.getStatus(
      "u1",
      new Date("2026-12-08T18:30:00Z"),
    );

    expect(status.todayDone).toBe(true);
  });
});
