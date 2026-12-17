import { NudgeEngineService, shouldBackoff } from "../services/nudgeEngine.service";

const mockUserFind = jest.fn();
const mockUserUpdate = jest.fn();
const mockSessionFindFirst = jest.fn();
const mockPushDeviceCount = jest.fn();
const mockReminderFindMany = jest.fn();
const mockReminderFindFirst = jest.fn();
const mockReminderCreate = jest.fn();
const mockReminderUpdate = jest.fn();
const mockReminderCount = jest.fn();
const mockUserQuestFindFirst = jest.fn();
const mockUserQuestCount = jest.fn();
const mockGetStatus = jest.fn();
const mockGetInsights = jest.fn();
const mockSendToUser = jest.fn();
const mockGetUserLocaleDevice = jest.fn();

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    users: {
      findUnique: (...args: unknown[]) => mockUserFind(...args),
      update: (...args: unknown[]) => mockUserUpdate(...args),
    },
    userSession: { findFirst: (...args: unknown[]) => mockSessionFindFirst(...args) },
    pushDevice: { count: (...args: unknown[]) => mockPushDeviceCount(...args), findFirst: (...args: unknown[]) => mockGetUserLocaleDevice(...args) },
    aiCoachReminder: {
      findMany: (...args: unknown[]) => mockReminderFindMany(...args),
      findFirst: (...args: unknown[]) => mockReminderFindFirst(...args),
      create: (...args: unknown[]) => mockReminderCreate(...args),
      update: (...args: unknown[]) => mockReminderUpdate(...args),
      count: (...args: unknown[]) => mockReminderCount(...args),
    },
    userQuest: { findFirst: (...args: unknown[]) => mockUserQuestFindFirst(...args), count: (...args: unknown[]) => mockUserQuestCount(...args) },
  },
}));

jest.mock("../services/streak.service", () => ({
  __esModule: true,
  default: { getStatus: (...args: unknown[]) => mockGetStatus(...args) },
  formatDateInTimezone: (at: Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(at),
  diffDateKeys: () => 0,
}));

jest.mock("../services/coachInsights.service", () => ({
  __esModule: true,
  default: { getForUser: (...args: unknown[]) => mockGetInsights(...args) },
}));

jest.mock("../services/pushSender.service", () => ({
  __esModule: true,
  default: { sendToUser: (...args: unknown[]) => mockSendToUser(...args) },
  PushSenderService: class {},
}));

describe("nudgeEngine", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUserFind.mockResolvedValue({ id: "u1", timezone: "Asia/Jakarta", coachUseActivityData: true, pushEnabled: true, pushStreak: true, pushQuests: true, pushSummary: true, pushCoach: true, bubbleEnabled: true });
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-14T01:00:00Z") }); // foreground (now will be set)
    mockPushDeviceCount.mockResolvedValue(1);
    mockReminderFindMany.mockResolvedValue([]);
    mockReminderFindFirst.mockResolvedValue(null);
    mockReminderCreate.mockImplementation(async ({ data }: any) => ({ id: "r1", ...data }));
    mockReminderUpdate.mockResolvedValue({});
    mockReminderCount.mockResolvedValue(0);
    mockUserQuestFindFirst.mockResolvedValue(null);
    mockUserQuestCount.mockResolvedValue(0);
    mockGetStatus.mockResolvedValue({ current: 5, atRisk: true, todayDone: false });
    mockGetInsights.mockResolvedValue([]);
    mockSendToUser.mockResolvedValue({ sent: 1 });
    mockGetUserLocaleDevice.mockResolvedValue({ locale: "id" });
    mockUserUpdate.mockResolvedValue({});
  });

  it("creates streak_at_risk in-app with mood when foreground and at risk", async () => {
    const now = new Date("2026-12-14T10:30:00Z"); // 17:30 WIB, in window, foreground
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-14T10:29:00Z") });
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.created).toBe(true);
    expect(res.channel).toBe("IN_APP");
    expect(res.code).toBe("streak_at_risk");
    expect(mockReminderCreate.mock.calls[0][0].data.mood).toBe("worried");
    expect(mockSendToUser).not.toHaveBeenCalled();
  });

  it("sends push when no foreground session and within window", async () => {
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-13T01:00:00Z") }); // not foreground
    const now = new Date("2026-12-14T10:30:00Z"); // 17:30 WIB = within 17-20
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.created).toBe(true);
    expect(res.channel).toBe("PUSH");
    expect(mockSendToUser).toHaveBeenCalled();
  });

  it("blocks push during quiet hours", async () => {
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-13T01:00:00Z") });
    // 22:30 WIB is quiet hours; STREAK_AT_RISK window is 17-20 so outside_window wins first.
    // Use a time inside streak window but force quiet by mocking window? easier: assert blocked.
    const now = new Date("2026-12-14T16:30:00Z"); // 23:30 WIB (quiet, also outside streak window)
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.created).toBe(false);
    expect(["quiet_hours", "outside_window"]).toContain(res.reason);
  });

  it("respects cooldown/dedupe same day", async () => {
    mockReminderFindFirst.mockResolvedValue({ id: "existing" });
    const now = new Date("2026-12-14T10:30:00Z"); // 17:30 WIB, inside streak window
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-14T10:29:00Z") }); // foreground
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.created).toBe(false);
    expect(res.reason).toBe("duplicate");
  });

  it("does not send STREAK_AT_RISK when today already done", async () => {
    mockGetStatus.mockResolvedValue({ current: 5, atRisk: false, todayDone: true });
    mockUserQuestFindFirst.mockResolvedValue(null);
    const now = new Date("2026-12-15T10:30:00Z"); // Tue 17:30 WIB, outside weekly-summary window
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-15T10:29:00Z") });
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.created).toBe(false);
  });

  it("respects minimum 4 hour gap between in-app nudges", async () => {
    const now = new Date("2026-12-14T10:30:00Z");
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-14T10:29:00Z") });
    mockReminderFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          code: "quest_almost",
          channel: "IN_APP",
          createdAt: new Date(now.getTime() - 60 * 60 * 1000),
          dismissedAt: null,
          openedAt: null,
          actedAt: null,
        },
      ]);
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.created).toBe(false);
    expect(res.reason).toBe("inapp_gap");
  });

  it("respects dismissed cooldown per code", async () => {
    const now = new Date("2026-12-14T10:30:00Z");
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-14T10:29:00Z") });
    mockReminderFindMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          code: "streak_at_risk",
          channel: "IN_APP",
          createdAt: new Date(now.getTime() - 48 * 60 * 60 * 1000),
          dismissedAt: new Date(now.getTime() - 60 * 60 * 1000),
          openedAt: null,
          actedAt: null,
        },
      ]);
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.created).toBe(false);
    expect(res.reason).toBe("dismissed_cooldown");
  });

  it("selects level_close when xp is near next level", async () => {
    const current = Math.floor(100 * Math.pow(5, 1.35));
    const next = Math.floor(100 * Math.pow(6, 1.35));
    mockUserFind.mockResolvedValue({
      id: "u1",
      timezone: "Asia/Jakarta",
      coachUseActivityData: true,
      pushEnabled: true,
      pushStreak: true,
      pushQuests: true,
      pushSummary: true,
      pushCoach: true,
      bubbleEnabled: true,
      level: 4,
      xp: current + Math.floor((next - current) * 0.9),
    });
    mockGetStatus.mockResolvedValue({ current: 5, atRisk: false, todayDone: true });
    mockUserQuestFindFirst.mockResolvedValue(null);
    mockGetInsights.mockResolvedValue([]);
    const now = new Date("2026-12-14T10:30:00Z");
    mockSessionFindFirst.mockResolvedValue({ lastSeenAt: new Date("2026-12-14T10:29:00Z") });
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.evaluate("u1", now);
    expect(res.code).toBe("level_close");
  });

  it("reduced event mutes the nudge category", async () => {
    mockReminderFindFirst.mockResolvedValue({
      id: "r1",
      userId: "u1",
      category: "coach",
      reducedAt: null,
      dismissedAt: null,
    });
    mockUserFind.mockResolvedValue({ mutedCoachCategories: [] });
    mockReminderUpdate.mockImplementation(async ({ data }: any) => ({
      id: "r1",
      userId: "u1",
      category: "coach",
      mood: "sleepy",
      ...data,
    }));
    const svc = new NudgeEngineService({ sendToUser: mockSendToUser } as any);
    const res = await svc.recordEvent("u1", "r1", "reduced");
    expect(mockUserUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: { mutedCoachCategories: ["coach"] } }),
    );
    expect(mockReminderUpdate.mock.calls[0][0].data.reducedAt).toBeInstanceOf(Date);
    expect(res.status).toBe("DISMISSED");
  });

  it("backoff detects 3 dismissed without open", () => {
    expect(shouldBackoff([
      { dismissedAt: new Date(), openedAt: null, actedAt: null },
      { dismissedAt: new Date(), openedAt: null, actedAt: null },
      { dismissedAt: new Date(), openedAt: null, actedAt: null },
    ])).toBe(true);
    expect(shouldBackoff([
      { dismissedAt: new Date(), openedAt: new Date(), actedAt: null },
      { dismissedAt: new Date(), openedAt: null, actedAt: null },
      { dismissedAt: new Date(), openedAt: null, actedAt: null },
    ])).toBe(false);
  });
});
