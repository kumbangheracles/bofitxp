import "dotenv/config";
import { backfillStreaks } from "../services/streakBackfill.service";
import prisma from "../utils/prisma";

async function main() {
  const apply = process.env.BACKFILL_APPLY === "1";
  const result = await backfillStreaks({ dryRun: !apply });

  console.log(
    `Scanned ${result.scanned} user(s); ${result.changed} need streak backfill.`,
  );
  for (const change of result.changes) {
    console.log(`- ${change.userId}: ${JSON.stringify(change.patch)}`);
  }

  if (result.dryRun) {
    console.log("Dry-run only. Set BACKFILL_APPLY=1 to write changes.");
  } else {
    console.log(`Updated ${result.updated} user(s).`);
  }
}

main()
  .catch((error) => {
    console.error("Streak backfill failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
