export type StreakStatus = {
  current: number;
  longest: number;
  freezes: number;
  todayDone: boolean;
  atRisk: boolean;
  timezone: string;
  activeDates: string[];
};
