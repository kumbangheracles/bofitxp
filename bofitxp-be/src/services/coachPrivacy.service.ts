import prisma from "../utils/prisma";

export interface CoachPrivacyState {
  useActivityData: boolean;
}

export class CoachPrivacyService {
  async get(userId: string): Promise<CoachPrivacyState> {
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: { coachUseActivityData: true },
    });

    if (!user) throw new Error("User not found");

    return { useActivityData: user.coachUseActivityData !== false };
  }

  async update(
    userId: string,
    useActivityData: boolean,
  ): Promise<CoachPrivacyState> {
    const user = await prisma.users.update({
      where: { id: userId },
      data: { coachUseActivityData: useActivityData },
      select: { coachUseActivityData: true },
    });

    return { useActivityData: user.coachUseActivityData !== false };
  }
}

export default new CoachPrivacyService();
