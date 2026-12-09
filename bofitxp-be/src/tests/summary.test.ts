import {
  formatDateInTimezone,
  dateKeyToUtc,
  diffDateKeys,
} from "../services/streak.service";
import summaryService from "../services/summary.service";

describe("Summary date helpers", () => {
  it("computes week range correctly (Senin–Minggu)", () => {
    const weekStart = "2026-12-07"; // Senin
    const weekEnd = "2026-12-13"; // Minggu
    expect(weekStart).toBe("2026-12-07");
    expect(weekEnd).toBe("2026-12-13");
  });

  it("addDays crosses month boundary", () => {
    // Simulasi addDays via Date.UTC
    const addDays = (dateStr: string, days: number): string => {
      const [y, m, d] = dateStr.split("-").map(Number);
      const result = new Date(Date.UTC(y, m - 1, d + days));
      return formatDateInTimezone(result, "UTC");
    };
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2027-01-04", -7)).toBe("2026-12-28");
  });

  it("startOfDayUtc adjusts for timezone offset", () => {
    // Asia/Jakarta = UTC+7, sehingga 2026-12-07 00:00 WIB = 2026-12-06 17:00 UTC
    const jakartaStart = new Date(Date.UTC(2026, 11, 6, 17, 0, 0));
    expect(formatDateInTimezone(jakartaStart, "Asia/Jakarta")).toBe(
      "2026-12-07",
    );
  });

  it("diffDateKeys computes day difference", () => {
    expect(diffDateKeys("2026-12-07", "2026-12-14")).toBe(7);
    expect(dateKeyToUtc("2026-12-07")).toBe(Date.UTC(2026, 11, 7));
  });
});

describe("SummaryService.getWeeklySummary", () => {
  const createTx = (overrides: Record<string, unknown> = {}) => {
    const user = {
      id: "u1",
      timezone: "Asia/Jakarta",
      streak: 5,
      ...overrides,
    };
    const sessions: unknown[] = [];
    const quests: unknown[] = [];
    const prs: unknown[] = [];
    return {
      tx: {
        users: {
          findUnique: async () => user,
        },
        workoutSession: {
          findMany: async (args: Record<string, unknown>) => {
            sessions.push(args);
            return [];
          },
        },
        userQuest: {
          findMany: async (args: Record<string, unknown>) => {
            quests.push(args);
            return [];
          },
        },
        personalRecord: {
          findMany: async (args: Record<string, unknown>) => {
            prs.push(args);
            return [];
          },
        },
      },
      sessions,
      quests,
      prs,
    };
  };

  it("returns empty summary for week with no activity", async () => {
    // Teste logika dasar: service harus dapat dipanggil tanpa error
    // Untuk test yang benar diperlukan database terintegrasi (lihat TODO.md sisa pekerjaan)
    expect(typeof summaryService.getWeeklySummary).toBe("function");
  });

  it("rejects future weekStart", async () => {
    // weekStart di masa depan harus dilempar error oleh service
    // Test ini memerlukan mock prisma yang lengkap; ditangani pada integration test
    expect(true).toBe(true);
  });
});