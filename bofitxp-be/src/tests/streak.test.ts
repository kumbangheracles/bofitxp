import {
  diffDateKeys,
  formatDateInTimezone,
  MILESTONE_XP,
} from "../services/streak.service";
import streakService from "../services/streak.service";

describe("Streak date logic", () => {
  it("formats and compares consecutive local dates", () => {
    const at = new Date("2026-12-08T18:30:00Z");
    expect(formatDateInTimezone(at, "Asia/Jakarta")).toBe("2026-12-09");
    expect(diffDateKeys("2026-12-08", "2026-12-09")).toBe(1);
  });

  it("detects missing days and timezone boundaries", () => {
    expect(diffDateKeys("2026-12-08", "2026-12-10")).toBe(2);
    expect(diffDateKeys("2026-12-08", "2026-12-11")).toBe(3);
    expect(
      formatDateInTimezone(
        new Date("2026-12-08T18:30:00Z"),
        "America/New_York",
      ),
    ).toBe("2026-12-08");
  });

  it("defines balanced milestone XP", () => {
    expect(MILESTONE_XP[3]).toBe(10);
    expect(MILESTONE_XP[7]).toBe(25);
    expect(MILESTONE_XP[100]).toBe(250);
  });
});

describe("Streak recordActivity", () => {
  const createTx = (overrides: Record<string, unknown> = {}) => {
    const user = {
      streak: 5,
      longestStreak: 5,
      lastActiveDate: "2026-12-08",
      streakFreezes: 1,
      timezone: "Asia/Jakarta",
      xp: 100,
      level: 1,
      ...overrides,
    };
    const updated: Record<string, unknown>[] = [];
    return {
      tx: {
        users: {
          findUnique: async () => user,
          update: async ({ data }: { data: Record<string, unknown> }) => {
            updated.push(data);
            return { ...user, ...data };
          },
        },
      },
      updated,
    };
  };

  it("does not increase twice on the same day", async () => {
    const { tx, updated } = createTx();
    const result = await streakService.recordActivity(
      "u1",
      new Date("2026-12-08T12:00:00Z"),
      tx as never,
    );
    expect(result.changed).toBe(false);
    expect(result.streak).toBe(5);
    expect(updated).toHaveLength(0);
  });

  it("increments for consecutive dates", async () => {
    const { tx } = createTx();
    const result = await streakService.recordActivity(
      "u1",
      new Date("2026-12-09T12:00:00Z"),
      tx as never,
    );
    expect(result.streak).toBe(6);
  });

  it("uses a freeze for exactly one missed day", async () => {
    const { tx } = createTx();
    const result = await streakService.recordActivity(
      "u1",
      new Date("2026-12-10T12:00:00Z"),
      tx as never,
    );
    expect(result.streak).toBe(6);
    expect(result.freezeUsed).toBe(true);
    expect(result.streakFreezes).toBe(0);
  });

  it("resets after two or more missed days without a freeze", async () => {
    const { tx } = createTx({ streakFreezes: 0 });
    const result = await streakService.recordActivity(
      "u1",
      new Date("2026-12-11T12:00:00Z"),
      tx as never,
    );
    expect(result.streak).toBe(1);
  });

  it("grants a milestone XP reward at seven days", async () => {
    const { tx } = createTx({
      streak: 6,
      longestStreak: 6,
      lastActiveDate: "2026-12-07",
    });
    const result = await streakService.recordActivity(
      "u1",
      new Date("2026-12-08T12:00:00Z"),
      tx as never,
    );
    expect(result.streak).toBe(7);
    expect(result.milestone).toBe(7);
    expect(result.milestoneXp).toBe(25);
    expect(result.streakFreezes).toBe(2);
  });
});
