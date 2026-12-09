export type WeeklySummary = {
  weekStart: string;
  weekEnd: string;
  sessions: number;
  activeDays: number;
  totalVolumeKg: number;
  totalDurationSec: number;
  questsCompleted: number;
  xpEarned: number;
  newPRs: Array<{
    exerciseId: string;
    type: string;
    value: number;
  }>;
  vsPreviousWeek: {
    sessionsDelta: number;
    volumeDeltaPct: number | null;
  };
  streak: {
    current: number;
  };
};