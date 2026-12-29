import prisma from "../utils/prisma";

class PlanService {
  PLANS = {
    free: { categories: ["daily", "weekly"], dailyGenerate: 5, aiCoach: false },
    pro: {
      categories: ["daily", "weekly", "special"],
      dailyGenerate: 15,
      aiCoach: true,
    },
  };

  async getPlan(userId: string, role?: string) {
    if (role === "ADMIN")
      return { name: "pro", ...this.PLANS.pro, dailyGenerate: Infinity };

    const now = new Date();
    const active = await prisma.subscription.findFirst({
      where: { userId, startsAt: { lte: now }, expiresAt: { gt: now } },
    });
    const name = active ? "pro" : "free";
    return { name, ...this.PLANS[name] };
  }

  async grantProPlanToUser(userId: string, days: number) {
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) throw new Error("User not found");

    const now = new Date();
    const last = await prisma.subscription.findFirst({
      where: { userId, expiresAt: { gt: now } },
      orderBy: { expiresAt: "desc" },
    });

    const startsAt = last?.expiresAt ?? now;
    const expiresAt = new Date(startsAt.getTime() + days * 86_400_000);

    return prisma.subscription.create({
      data: { userId, source: "ADMIN_GRANT", startsAt, expiresAt },
    });
  }

  async revokeGrantedPro(userId: string) {
    const now = new Date();
    return prisma.subscription.updateMany({
      where: { userId, source: "ADMIN_GRANT", expiresAt: { gt: now } },
      data: { expiresAt: now },
    });
  }
}

export const planService = new PlanService();
