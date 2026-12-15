/**
 * Nudge metrics (Phase 5). No message content is printed.
 * Usage: npx ts-node -r tsconfig-paths/register src/scripts/nudge-metrics.ts
 */
import prisma from "../utils/prisma";

async function main() {
  const rows = await (prisma as any).aiCoachReminder.findMany({
    where: { code: { not: null } },
    select: { code: true, shownAt: true, openedAt: true, actedAt: true, dismissedAt: true, channel: true },
  });

  const byCode: Record<string, { shown: number; opened: number; acted: number; dismissed: number; total: number }> = {};
  for (const r of rows) {
    const k = r.code as string;
    byCode[k] ??= { shown: 0, opened: 0, acted: 0, dismissed: 0, total: 0 };
    byCode[k].total += 1;
    if (r.shownAt) byCode[k].shown += 1;
    if (r.openedAt) byCode[k].opened += 1;
    if (r.actedAt) byCode[k].acted += 1;
    if (r.dismissedAt) byCode[k].dismissed += 1;
  }

  const users = await (prisma as any).users.count();
  const optOut = {
    pushEnabledFalse: await (prisma as any).users.count({ where: { pushEnabled: false } }),
    pushStreakFalse: await (prisma as any).users.count({ where: { pushStreak: false } }),
    pushQuestsFalse: await (prisma as any).users.count({ where: { pushQuests: false } }),
    pushSummaryFalse: await (prisma as any).users.count({ where: { pushSummary: false } }),
    pushCoachFalse: await (prisma as any).users.count({ where: { pushCoach: false } }),
    bubbleEnabledFalse: await (prisma as any).users.count({ where: { bubbleEnabled: false } }),
  };

  console.log(JSON.stringify({ totalUsers: users, byCode, optOut }, null, 2));
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
