export const COACH_INSIGHT_RULES = {
  streakAtRiskMin: 3,
  inactiveDays: 3,
  volumeDropRatio: 0.75,
  volumePrevMinSessions: 2,
  volumeUpMinSessions: 2,
  prWindowDays: 7,
  questLowRate: 0.4,
  questGoodRate: 0.8,
  maxInsights: 3,
} as const;
