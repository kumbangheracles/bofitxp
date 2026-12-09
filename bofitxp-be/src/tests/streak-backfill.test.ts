import {
  computeStreakBackfill,
  hasStreakBackfillPatch,
} from "../services/streakBackfill.service";

describe("computeStreakBackfill", () => {
  it("aligns a missing or stale longestStreak with the current streak", () => {
    expect(
      computeStreakBackfill({
        streak: 7,
        longestStreak: 4,
        streakFreezes: 0,
        timezone: "Asia/Jakarta",
      }),
    ).toEqual({ longestStreak: 7 });
    expect(
      computeStreakBackfill({
        streak: 7,
        longestStreak: null,
        streakFreezes: 0,
        timezone: "Asia/Jakarta",
      }),
    ).toEqual({ longestStreak: 7 });
  });

  it("keeps a higher historical longestStreak intact", () => {
    expect(
      computeStreakBackfill({
        streak: 3,
        longestStreak: 12,
        streakFreezes: 1,
        timezone: "Asia/Jakarta",
      }),
    ).toEqual({});
  });

  it("fills missing freeze and timezone defaults", () => {
    expect(
      computeStreakBackfill({
        streak: 0,
        longestStreak: 0,
        streakFreezes: null,
        timezone: null,
      }),
    ).toEqual({ streakFreezes: 0, timezone: "Asia/Jakarta" });
  });

  it("does not patch users that already have valid values", () => {
    const patch = computeStreakBackfill({
      streak: 5,
      longestStreak: 5,
      streakFreezes: 2,
      timezone: "Asia/Jakarta",
    });
    expect(hasStreakBackfillPatch(patch)).toBe(false);
  });
});
