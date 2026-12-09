import prisma from "../utils/prisma";

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

export type StreakBackfillUser = {
  streak?: number | null;
  longestStreak?: number | null;
  streakFreezes?: number | null;
  timezone?: string | null;
};

export type StreakBackfillPatch = {
  longestStreak?: number;
  streakFreezes?: number;
  timezone?: string;
};

export function computeStreakBackfill(
  user: StreakBackfillUser,
): StreakBackfillPatch {
  const patch: StreakBackfillPatch = {};
  const streak = user.streak ?? 0;
  const longestStreak = user.longestStreak ?? 0;

  if (longestStreak < streak) patch.longestStreak = streak;
  if (user.streakFreezes === null || user.streakFreezes === undefined) {
    patch.streakFreezes = 0;
  }
  if (!user.timezone) patch.timezone = DEFAULT_TIMEZONE;

  return patch;
}

export function hasStreakBackfillPatch(patch: StreakBackfillPatch): boolean {
  return Object.keys(patch).length > 0;
}

export type StreakBackfillOptions = {
  dryRun?: boolean;
  batchSize?: number;
};

export type StreakBackfillResult = {
  scanned: number;
  updated: number;
  changed: number;
  dryRun: boolean;
  changes: Array<{ userId: string; patch: StreakBackfillPatch }>;
};

export async function backfillStreaks(
  options: StreakBackfillOptions = {},
): Promise<StreakBackfillResult> {
  const dryRun = options.dryRun ?? true;
  const batchSize = options.batchSize ?? 200;

  let skip = 0;
  let scanned = 0;
  let updated = 0;
  const changes: StreakBackfillResult["changes"] = [];

  while (true) {
    const users = await prisma.users.findMany({
      skip,
      take: batchSize,
      orderBy: { id: "asc" },
      select: {
        id: true,
        streak: true,
        longestStreak: true,
        streakFreezes: true,
        timezone: true,
      },
    });

    if (users.length === 0) break;

    for (const user of users) {
      scanned++;
      const patch = computeStreakBackfill(user);
      if (!hasStreakBackfillPatch(patch)) continue;

      changes.push({ userId: user.id, patch });
      if (!dryRun) {
        await prisma.users.update({ where: { id: user.id }, data: patch });
        updated++;
      }
    }

    if (users.length < batchSize) break;
    skip += users.length;
  }

  return { scanned, updated, changed: changes.length, dryRun, changes };
}

export default { computeStreakBackfill, backfillStreaks };
