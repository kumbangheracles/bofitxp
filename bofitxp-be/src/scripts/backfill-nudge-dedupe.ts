/**
 * Backfill dedupeKey for AiCoachReminder rows.
 * Run BEFORE `prisma db push` (unique index).
 *
 * Usage:
 *   npx ts-node -r tsconfig-paths/register -r dotenv/config src/scripts/backfill-nudge-dedupe.ts
 */
import "dotenv/config";
import prisma from "../utils/prisma";

async function main() {
  const db = prisma as any;

  const rows = await db.aiCoachReminder.findMany({
    select: { id: true, userId: true, code: true, dateKey: true, type: true, createdAt: true, dedupeKey: true },
    orderBy: { createdAt: "asc" },
  });
  const missingRows = rows.filter((r: any) => r.dedupeKey === null || r.dedupeKey === undefined || r.dedupeKey === "");
  console.log(`AiCoachReminder total=${rows.length} missing_dedupeKey=${missingRows.length}`);

  const used = new Set<string>();
  for (const r of rows) {
    if (r.dedupeKey) used.add(r.dedupeKey as string);
  }

  let updated = 0;
  let deleted = 0;
  for (const row of missingRows) {
    const base = row.code && row.dateKey
      ? `${row.userId}:${row.code}:${row.dateKey}`
      : `legacy:${row.userId}:${row.type ?? "legacy"}:${row.id}`;

    if (used.has(base)) {
      await db.aiCoachReminder.delete({ where: { id: row.id } });
      deleted += 1;
      continue;
    }

    used.add(base);
    await db.aiCoachReminder.update({ where: { id: row.id }, data: { dedupeKey: base } });
    updated += 1;
  }

  console.log(`Backfill done. updated=${updated} deleted_duplicates=${deleted}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
