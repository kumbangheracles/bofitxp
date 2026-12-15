import prisma from "../utils/prisma";
import nudgeEngineService, { NudgeEngineService } from "../services/nudgeEngine.service";

const BATCH_LIMIT = 200;

export class AiCoachReminderJob {
  private intervalId?: NodeJS.Timeout;

  constructor(private readonly nudgeEngine: NudgeEngineService = nudgeEngineService) {}

  start() {
    if (this.intervalId) {
      return;
    }

    void this.run();

    this.intervalId = setInterval(
      () => {
        void this.run();
      },
      15 * 60 * 1000,
    );
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
  }

  async run() {
    try {
      const now = new Date();
      const users = await prisma.users.findMany({
        where: {
          isVerified: true,
          OR: [
            { pushEnabled: true },
            { bubbleEnabled: true },
            { streak: { gt: 0 } },
          ],
        },
        select: { id: true },
        take: BATCH_LIMIT,
      });

      let created = 0;
      for (const user of users) {
        const result = await this.nudgeEngine.evaluate(user.id, now).catch(() => null);
        if (result?.created) created += 1;
      }

      return { evaluated: users.length, created };
    } catch (error) {
      console.error("Failed to process AI coach nudges:", error);
      return { evaluated: 0, created: 0 };
    }
  }
}

export default new AiCoachReminderJob();
