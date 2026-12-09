import { PrismaClient } from "../generated/prisma/client";
import streakService from "../services/streak.service";

const testUrl = process.env.TEST_DATABASE_URL;
const describeDb = testUrl ? describe : describe.skip;

describeDb("StreakService integration with MongoDB", () => {
  let client: PrismaClient;
  const createdIds: string[] = [];

  const createUser = async (overrides: Record<string, unknown> = {}) => {
    const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const user = await client.users.create({
      data: {
        fullName: "Streak Test",
        username: `streak-${suffix}`,
        email: `streak-${suffix}@example.test`,
        password: "hashed",
        gender: "pria",
        streak: 0,
        longestStreak: 0,
        lastActiveDate: null,
        streakFreezes: 0,
        timezone: "Asia/Jakarta",
        xp: 0,
        level: 0,
        ...overrides,
      },
    });
    createdIds.push(user.id);
    return user;
  };

  const record = (userId: string, at: Date) =>
    client.$transaction((tx) => streakService.recordActivity(userId, at, tx));

  beforeAll(async () => {
    client = new PrismaClient({ datasourceUrl: testUrl });
    await client.$connect();
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await client.users.deleteMany({ where: { id: { in: createdIds } } });
    }
    await client.$disconnect();
  });

  it("commits consecutive-day increments inside one transaction", async () => {
    const user = await createUser();

    const first = await record(user.id, new Date("2026-12-08T03:00:00Z"));
    const second = await record(user.id, new Date("2026-12-09T03:00:00Z"));

    expect(first.streak).toBe(1);
    expect(second.streak).toBe(2);

    const persisted = await client.users.findUnique({
      where: { id: user.id },
    });
    expect(persisted?.streak).toBe(2);
    expect(persisted?.lastActiveDate).toBe("2026-12-09");
    expect(persisted?.longestStreak).toBe(2);
  });

  it("does not increase twice for two activities on the same day", async () => {
    const user = await createUser();

    const first = await record(user.id, new Date("2026-12-08T02:00:00Z"));
    const second = await record(user.id, new Date("2026-12-08T11:00:00Z"));

    expect(first.streak).toBe(1);
    expect(second.changed).toBe(false);
    expect(second.streak).toBe(1);
  });

  it("consumes a freeze for exactly one missed day", async () => {
    const user = await createUser({
      streak: 3,
      longestStreak: 3,
      lastActiveDate: "2026-12-06",
      streakFreezes: 1,
    });

    const result = await record(user.id, new Date("2026-12-08T03:00:00Z"));

    expect(result.freezeUsed).toBe(true);
    expect(result.streak).toBe(4);
    expect(result.streakFreezes).toBe(0);
  });

  it("rolls the day at local midnight rather than UTC midnight", async () => {
    const user = await createUser();

    await record(user.id, new Date("2026-12-08T18:30:00Z"));
    const persistedAfterFirst = await client.users.findUnique({
      where: { id: user.id },
    });
    expect(persistedAfterFirst?.lastActiveDate).toBe("2026-12-09");

    const nextDay = await record(user.id, new Date("2026-12-09T17:05:00Z"));
    expect(nextDay.streak).toBe(2);
    expect(nextDay.freezeUsed).toBe(false);
  });
});
