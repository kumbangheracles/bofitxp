import {
  CoachInsight,
  computeInsights,
  rankInsights,
} from "../services/coachInsights.service";
import { CoachContext } from "../services/coachContext.service";
import { formatDateInTimezone } from "../services/streak.service";

const NOW = new Date("2026-12-10T10:00:00Z");
const TZ = "Asia/Jakarta";

const dayKey = (offset: number) =>
  formatDateInTimezone(new Date(NOW.getTime() - offset * 86400000), TZ);

const buildDays = (
  workouts: Record<number, number> = {},
  quests: Record<number, number> = {},
) =>
  Array.from({ length: 14 }, (_, index) => {
    const offset = 13 - index;
    return {
      date: dayKey(offset),
      workouts: workouts[offset] ?? 0,
      questsDone: quests[offset] ?? 0,
    };
  });

const baseContext = (): CoachContext => ({
  generatedAt: NOW.toISOString(),
  privacy: { useActivityData: true },
  profile: {
    firstName: "Budi",
    age: 25,
    gender: "pria",
    heightCm: 175,
    weightKg: 75,
    bmi: 24.5,
    goal: "weight_loss",
    language: "id",
  },
  progress: { level: 1, xp: 100 },
  streak: {
    current: 5,
    longest: 10,
    freezes: 0,
    todayDone: true,
    atRisk: false,
  },
  last14Days: buildDays({ 0: 1 }),
  workouts: {
    last7d: { sessions: 2, volumeKg: 1000, activeDays: 2 },
    prev7d: { sessions: 2, volumeKg: 1000, activeDays: 2 },
    recentSessions: [],
    recentPRs: [],
  },
  quests: { active: [], finishedRecent: [], completionRate7d: null },
});

const codes = (insights: CoachInsight[]) => insights.map((item) => item.code);
const findInsight = (insights: CoachInsight[], code: string) =>
  insights.find((item) => item.code === code);

describe("coach insights", () => {
  it("harus mengembalikan kosong saat privacy off", () => {
    const context = baseContext();
    context.privacy.useActivityData = false;

    expect(computeInsights(context)).toEqual([]);
  });

  it("harus menandai streak berisiko saat streak >= 3 dan belum aktif", () => {
    const context = baseContext();
    context.streak = {
      ...context.streak!,
      current: 3,
      todayDone: false,
    };

    expect(findInsight(computeInsights(context), "STREAK_AT_RISK")?.params).toEqual(
      { streak: 3 },
    );

    context.streak = { ...context.streak!, current: 2 };
    expect(codes(computeInsights(context))).not.toContain("STREAK_AT_RISK");
  });

  it("tidak boleh menandai streak berisiko bila sudah aktif hari ini", () => {
    const context = baseContext();
    context.streak = {
      ...context.streak!,
      current: 10,
      todayDone: true,
    };

    expect(codes(computeInsights(context))).not.toContain("STREAK_AT_RISK");
  });

  it("harus menandai tidak latihan >= 3 hari", () => {
    const context = baseContext();
    context.last14Days = buildDays({ 4: 1 });

    const insight = findInsight(computeInsights(context), "INACTIVE_N_DAYS");
    expect(insight?.params).toEqual({ days: 4 });
  });

  it("tidak menandai tidak latihan bila masih < 3 hari", () => {
    const context = baseContext();
    context.last14Days = buildDays({ 2: 1 });

    expect(codes(computeInsights(context))).not.toContain("INACTIVE_N_DAYS");
  });

  it("harus memakai NO_DATA_YET saat tidak ada aktivitas sama sekali", () => {
    const context = baseContext();
    context.last14Days = buildDays();

    const result = codes(computeInsights(context));
    expect(result).toContain("NO_DATA_YET");
    expect(result).not.toContain("INACTIVE_N_DAYS");
  });

  it("harus menandai penurunan volume >= 25%", () => {
    const context = baseContext();
    context.workouts.last7d = { sessions: 2, volumeKg: 700, activeDays: 2 };
    context.workouts.prev7d = { sessions: 2, volumeKg: 1000, activeDays: 2 };

    const insight = findInsight(computeInsights(context), "VOLUME_DROP");
    expect(insight?.params.percent).toBe(30);
  });

  it("harus menandai penurunan volume tepat di ambang 25%", () => {
    const context = baseContext();
    context.workouts.last7d = { sessions: 2, volumeKg: 750, activeDays: 2 };
    context.workouts.prev7d = { sessions: 2, volumeKg: 1000, activeDays: 2 };

    expect(codes(computeInsights(context))).toContain("VOLUME_DROP");
  });

  it("tidak menandai penurunan volume bila masih di atas ambang", () => {
    const context = baseContext();
    context.workouts.last7d = { sessions: 2, volumeKg: 800, activeDays: 2 };
    context.workouts.prev7d = { sessions: 2, volumeKg: 1000, activeDays: 2 };

    expect(codes(computeInsights(context))).not.toContain("VOLUME_DROP");
  });

  it("harus menandai volume naik stabil", () => {
    const context = baseContext();
    context.workouts.last7d = { sessions: 2, volumeKg: 1200, activeDays: 2 };
    context.workouts.prev7d = { sessions: 2, volumeKg: 1000, activeDays: 2 };

    const insight = findInsight(computeInsights(context), "VOLUME_UP_STEADY");
    expect(insight?.params.percent).toBe(20);
  });

  it("tidak menandai volume naik bila salah satu minggu kurang sesi", () => {
    const context = baseContext();
    context.workouts.last7d = { sessions: 2, volumeKg: 1200, activeDays: 2 };
    context.workouts.prev7d = { sessions: 1, volumeKg: 1000, activeDays: 1 };

    expect(codes(computeInsights(context))).not.toContain("VOLUME_UP_STEADY");
  });

  it("harus menandai PR baru dalam 7 hari", () => {
    const context = baseContext();
    context.workouts.recentPRs = [
      { exercise: "bench-press", type: "MAX_WEIGHT", value: 100, date: dayKey(2) },
    ];

    expect(findInsight(computeInsights(context), "NEW_PR")?.params).toEqual({
      exercise: "bench-press",
      type: "MAX_WEIGHT",
      value: 100,
    });
  });

  it("tidak menandai PR yang lebih lama dari 7 hari", () => {
    const context = baseContext();
    context.workouts.recentPRs = [
      { exercise: "bench-press", type: "MAX_WEIGHT", value: 100, date: dayKey(8) },
    ];

    expect(codes(computeInsights(context))).not.toContain("NEW_PR");
  });

  it("harus menandai completion quest rendah dan tinggi", () => {
    const low = baseContext();
    low.quests.completionRate7d = 0.39;
    expect(findInsight(computeInsights(low), "QUEST_COMPLETION_LOW")?.params).toEqual(
      { percent: 39 },
    );

    const good = baseContext();
    good.quests.completionRate7d = 0.8;
    expect(findInsight(computeInsights(good), "QUEST_STREAK_GOOD")?.params).toEqual({
      percent: 80,
    });

    const mid = baseContext();
    mid.quests.completionRate7d = 0.5;
    const result = codes(computeInsights(mid));
    expect(result).not.toContain("QUEST_COMPLETION_LOW");
    expect(result).not.toContain("QUEST_STREAK_GOOD");
  });

  it("harus mengurutkan warn lalu positive lalu info dan membatasi 3", () => {
    const ranked = rankInsights([
      { code: "INFO", severity: "info", params: {} },
      { code: "WARN_A", severity: "warn", params: {} },
      { code: "POSITIVE", severity: "positive", params: {} },
      { code: "WARN_B", severity: "warn", params: {} },
    ]);

    expect(codes(ranked)).toEqual(["WARN_A", "WARN_B", "POSITIVE"]);
  });
});
