import { CoachContextService } from "../services/coachContext.service";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    users: { findUnique: jest.fn() },
    workoutSession: { findMany: jest.fn() },
    personalRecord: { findMany: jest.fn() },
    userQuest: { findMany: jest.fn() },
  },
}));

const mockedPrisma = prisma as jest.Mocked<typeof prisma>;
const mockUsersFindUnique = mockedPrisma.users.findUnique as jest.Mock;
const mockWorkoutFindMany = mockedPrisma.workoutSession.findMany as jest.Mock;
const mockPersonalRecordFindMany =
  mockedPrisma.personalRecord.findMany as jest.Mock;
const mockUserQuestFindMany = mockedPrisma.userQuest.findMany as jest.Mock;

describe("CoachContextService", () => {
  const service = new CoachContextService();
  const now = new Date("2026-12-10T10:00:00Z");
  const tz = "Asia/Jakarta";
  const lang: "id" = "id";

  const mockUser = {
    id: "u1",
    fullName: "Budi",
    age: 25,
    gender: "pria",
    body_weight: 75,
    body_height: 175,
    body_mass_index: 24.5,
    target_final: "weight_loss",
    level: 4,
    xp: 1200,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("harus melempar error saat user tidak ditemukan", async () => {
    mockUsersFindUnique.mockResolvedValue(null);

    await expect(
      service.buildCoachContext("missing", { now, tz, lang }),
    ).rejects.toThrow("User not found");
  });

  it("harus mengembalikan konteks lengkap dengan data user yang valid", async () => {
    mockUsersFindUnique.mockResolvedValue(mockUser);
    mockWorkoutFindMany.mockResolvedValue([]);
    mockUserQuestFindMany.mockResolvedValue([]);
    mockPersonalRecordFindMany.mockResolvedValue([]);

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    expect(context.profile.firstName).toBe("Budi");
    expect(context.profile.age).toBe(25);
    expect(context.profile.gender).toBe("pria");
    expect(context.profile.heightCm).toBe(175);
    expect(context.profile.weightKg).toBe(75);
    expect(context.profile.bmi).toBe(24.5);
    expect(context.profile.goal).toBe("weight_loss");
    expect(context.profile.language).toBe("id");
    expect(context.progress.level).toBe(4);
    expect(context.progress.xp).toBe(1200);
    expect(context.last14Days).toHaveLength(14);
    expect(context.workouts.last7d.sessions).toBe(0);
    expect(context.workouts.prev7d.sessions).toBe(0);
    expect(context.workouts.recentSessions).toHaveLength(0);
    expect(context.workouts.recentPRs).toHaveLength(0);
    expect(context.quests.active).toHaveLength(0);
    expect(context.quests.finishedRecent).toHaveLength(0);
    expect(context.quests.completionRate7d).toBeNull();
  });

  it("harus menangani field profil yang null secara aman", async () => {
    const userWithNulls = {
      ...mockUser,
      fullName: null,
      age: null,
      gender: null,
      body_weight: null,
      body_height: null,
      body_mass_index: null,
      target_final: null,
      level: null,
      xp: null,
    };
    mockUsersFindUnique.mockResolvedValue(userWithNulls);
    mockWorkoutFindMany.mockResolvedValue([]);
    mockUserQuestFindMany.mockResolvedValue([]);
    mockPersonalRecordFindMany.mockResolvedValue([]);

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    expect(context.profile.firstName).toBe("User");
    expect(context.profile.age).toBeNull();
    expect(context.profile.gender).toBeNull();
    expect(context.profile.heightCm).toBeNull();
    expect(context.profile.weightKg).toBeNull();
    expect(context.profile.bmi).toBeNull();
    expect(context.profile.goal).toBeNull();
    expect(context.progress.level).toBe(0);
    expect(context.progress.xp).toBe(0);
  });

  it("harus menghitung last14Days dengan data latihan dan quest", async () => {
    mockUsersFindUnique.mockResolvedValue(mockUser);
    mockWorkoutFindMany.mockResolvedValue([
      { endedAt: new Date("2026-12-09T08:00:00.000Z") },
      { endedAt: new Date("2026-12-09T10:00:00.000Z") },
    ]);
    mockUserQuestFindMany.mockResolvedValue([
      {
        finishedAt: new Date("2026-12-09T09:00:00.000Z"),
        quest: { title: "Quest Test", quest_category: "daily", difficulty: "easy" },
      },
    ]);
    mockPersonalRecordFindMany.mockResolvedValue([]);

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    const dec9 = context.last14Days.find((d) => d.date === "2026-12-09");
    expect(dec9).toBeDefined();
    expect(dec9?.workouts).toBe(2);
    expect(dec9?.questsDone).toBe(1);
  });

  it("harus membatasi recentSessions maksimal 5 dan latihan per sesi maksimal 5", async () => {
    const manySessions = Array.from({ length: 10 }, (_, i) => ({
      id: `s${i}`,
      endedAt: new Date(`2026-12-${String(10 - i).padStart(2, "0")}T08:00:00.000Z`),
      durationSec: 3600,
      totalVolumeKg: 1000,
      entries: Array.from({ length: 8 }, (_, j) => ({
        exerciseId: `ex${j}`,
        exerciseName: `Exercise ${j}`,
        order: j,
        sets: [
          { setNumber: 1, reps: 10, weightKg: 50, completed: true },
        ],
      })),
    }));
    mockUsersFindUnique.mockResolvedValue(mockUser);
    mockWorkoutFindMany.mockResolvedValue(manySessions);
    mockUserQuestFindMany.mockResolvedValue([]);
    mockPersonalRecordFindMany.mockResolvedValue([]);

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    expect(context.workouts.recentSessions).toHaveLength(5);
    context.workouts.recentSessions.forEach((session) => {
      expect(session.exercises).toHaveLength(5);
    });
  });

  it("harus membatasi recentPRs maksimal 5", async () => {
    const manyPRs = Array.from({ length: 10 }, (_, i) => ({
      id: `pr${i}`,
      exerciseId: `ex${i}`,
      type: "MAX_WEIGHT",
      value: 50 + i,
      achievedAt: new Date(`2026-12-${String(10 - i).padStart(2, "0")}T08:00:00.000Z`),
    }));
    mockUsersFindUnique.mockResolvedValue(mockUser);
    mockWorkoutFindMany.mockResolvedValue([]);
    mockUserQuestFindMany.mockResolvedValue([]);
    mockPersonalRecordFindMany.mockResolvedValue(manyPRs.slice(0, 5));

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    expect(context.workouts.recentPRs).toHaveLength(5);
  });

  it("harus menyertakan streak status dari streakService", async () => {
    mockUsersFindUnique.mockResolvedValue(mockUser);
    mockWorkoutFindMany.mockResolvedValue([]);
    mockUserQuestFindMany.mockResolvedValue([]);
    mockPersonalRecordFindMany.mockResolvedValue([]);

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    expect(context.streak).not.toBeNull();
    expect(context.streak?.current).toBeGreaterThanOrEqual(0);
    expect(context.streak?.atRisk).toBeDefined();
  });

  it("harus menonaktifkan data aktivitas saat coachUseActivityData false", async () => {
    mockUsersFindUnique.mockResolvedValue({
      ...mockUser,
      coachUseActivityData: false,
    });

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    expect(context.privacy.useActivityData).toBe(false);
    expect(context.profile.firstName).toBe("Budi");
    expect(context.streak).toBeNull();
    expect(context.last14Days).toHaveLength(0);
    expect(context.workouts.last7d.sessions).toBe(0);
    expect(context.workouts.prev7d.sessions).toBe(0);
    expect(context.workouts.recentSessions).toHaveLength(0);
    expect(context.workouts.recentPRs).toHaveLength(0);
    expect(context.quests.active).toHaveLength(0);
    expect(context.quests.finishedRecent).toHaveLength(0);
    expect(mockWorkoutFindMany).not.toHaveBeenCalled();
    expect(mockUserQuestFindMany).not.toHaveBeenCalled();
    expect(mockPersonalRecordFindMany).not.toHaveBeenCalled();
  });

  it("harus menganggap data aktivitas aktif bila field belum ada", async () => {
    mockUsersFindUnique.mockResolvedValue(mockUser);
    mockWorkoutFindMany.mockResolvedValue([]);
    mockUserQuestFindMany.mockResolvedValue([]);
    mockPersonalRecordFindMany.mockResolvedValue([]);

    const context = await service.buildCoachContext("u1", { now, tz, lang });

    expect(context.privacy.useActivityData).toBe(true);
  });
});