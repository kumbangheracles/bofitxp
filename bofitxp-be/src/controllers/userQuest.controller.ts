import { Request, Response } from "express";
import {
  GeneratedQuest,
  UserQuestService,
} from "../services/userQuest.service";
import logger from "../utils/pino";
import { IReqUser } from "../middlewares/auth.middleware";
import prisma from "../utils/prisma";
import { Role } from "../generated/prisma/enums";
import { planService } from "../services/plan.service";
const userQuestService = new UserQuestService();
export default {
  async generateQuests(req: Request, res: Response) {
    const userId = (req as IReqUser).user?.id;
    const userRole = (req as IReqUser).user?.role;
    const { quest_category, total } = req.query;
    try {
      if (!userId) {
        return res.status(403).json({
          message: "Unauthorized",
          data: null,
        });
      }

      // Rate limit: MEMBER maksimal 5x generate quest per hari
      let shouldIncrementCount = false;
      let nextGenerateCount = 0;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (userRole === "MEMBER") {
        const user = await prisma.users.findUnique({
          where: { id: userId },
          select: {
            aiQuestGenerateCount: true,
            aiQuestGenerateLastDate: true,
          },
        });

        const lastDate = user?.aiQuestGenerateLastDate
          ? new Date(user.aiQuestGenerateLastDate)
          : null;
        const isSameDay = lastDate && lastDate.getTime() === today.getTime();

        const currentCount = isSameDay ? (user?.aiQuestGenerateCount ?? 0) : 0;

        if (currentCount >= 5) {
          return res.status(429).json({
            message:
              "Batas generate quest AI harian sudah tercapai (5x). Silakan coba lagi besok.",
            data: null,
          });
        }

        shouldIncrementCount = true;
        nextGenerateCount = currentCount + 1;
      }

      const category = quest_category?.toString() || "daily";

      const questTotal = total ? Number(total) : undefined;

      let result;

      switch (category) {
        case "daily":
          result = await userQuestService.generateQuestsDaily(
            userId,
            questTotal ?? 5,
          );
          break;

        case "weekly":
          result = await userQuestService.generateQuestsWeekly(
            userId,
            questTotal ?? 3,
          );
          break;

        case "special":
          result = await userQuestService.generateQuestsSpecial(
            userId,
            questTotal ?? 2,
          );
          break;

        default:
          return res.status(400).json({
            message:
              "Invalid quest category. Available categories: daily, weekly, special",
            data: null,
          });
      }

      logger.info(
        {
          userId,
          category,
          quests: result.quests,
        },
        result.message,
      );

      // Increment generate count untuk MEMBER setelah generate berhasil
      if (shouldIncrementCount && userId) {
        await prisma.users.update({
          where: { id: userId },
          data: {
            aiQuestGenerateCount: nextGenerateCount,
            aiQuestGenerateLastDate: today,
          },
        });
      }

      return res.status(200).json({
        message: result.message,
        data: result.quests,
      });
    } catch (error: any) {
      logger.error(
        {
          err: error,
          quest_category: quest_category,
        },
        "Failed generate quests",
      );

      return res.status(400).json({
        message: error.message,
        data: null,
      });
    }
  },
  async generateQuestsV2(req: Request, res: Response) {
    const user = (req as IReqUser).user;
    if (!user?.id)
      return res.status(403).json({ message: "Unauthorized", data: null });

    const userId = user.id;
    const category = req.query.quest_category?.toString() || "daily";
    const defaults: Record<string, number> = {
      daily: 5,
      weekly: 3,
      special: 2,
    };
    if (!(category in defaults)) {
      return res
        .status(400)
        .json({ message: "Invalid quest category", data: null });
    }

    let reserved = false;
    try {
      const plan = await planService.getPlan(userId, user.role as Role);
      if (!plan.categories.includes(category)) {
        return res.status(403).json({
          message: "Fitur khusus Pro",
          data: { code: "PRO_REQUIRED" },
        });
      }

      if (user.role === "MEMBER") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // reset kalau sudah ganti hari
        await prisma.users.updateMany({
          where: {
            id: userId,
            OR: [
              { aiQuestGenerateLastDate: { isSet: false } },
              { aiQuestGenerateLastDate: null },
              { aiQuestGenerateLastDate: { lt: today } },
            ],
          },
          data: { aiQuestGenerateCount: 0, aiQuestGenerateLastDate: today },
        });

        // cek limit dan tambah sekaligus
        const { count } = await prisma.users.updateMany({
          where: {
            id: userId,
            aiQuestGenerateCount: { lt: plan.dailyGenerate },
          },
          data: { aiQuestGenerateCount: { increment: 1 } },
        });
        if (!count) {
          return res.status(429).json({
            message: "Batas generate quest harian tercapai",
            data: null,
          });
        }
        reserved = true;
      }

      const max = defaults[category];
      const total = Math.min(
        Math.max(Math.trunc(Number(req.query.total)) || max, 1),
        max,
      );
      const generate = {
        daily: () => userQuestService.generateQuestsDaily(userId, total),
        weekly: () => userQuestService.generateQuestsWeekly(userId, total),
        special: () => userQuestService.generateQuestsSpecial(userId, total),
      }[category as "daily" | "weekly" | "special"];

      const result = await generate();
      return res
        .status(200)
        .json({ message: result.message, data: result.quests });
    } catch (error: any) {
      if (reserved) {
        // generate gagal, kembalikan kuota
        await prisma.users.update({
          where: { id: userId },
          data: { aiQuestGenerateCount: { decrement: 1 } },
        });
      }
      logger.error({ err: error, category }, "Failed generate quests");
      return res.status(400).json({ message: error.message, data: null });
    }
  },

  async finishedQuest(req: Request, res: Response) {
    try {
      const { userQuestId, questId } = req.params;
      const userId = (req as IReqUser).user?.id;
      const result = await userQuestService.finishedQuest(
        userQuestId,
        userId as string,
        questId,
      );
      logger.info(
        { quests: result },
        `Success update ${result.quest.quest.title} quests`,
      );

      return res.status(200).json({
        message: "Success finishing quests",
        data: result,
      });
    } catch (error: any) {
      const status = error.message === "Invalid Id" ? 403 : 400;
      logger.error(
        {
          err: error,
        },
        "Failed finishing quests",
      );
      return res.status(status).json({
        message: error.message,
        data: null,
      });
    }
  },

  async getAll(req: Request, res: Response) {
    const { quest_category } = req.query;
    try {
      const userId = (req as IReqUser).user?.id;

      if (!userId) {
        return res.status(403).json({
          message: "Unauthorized",
          data: null,
        });
      }
      const plan = await planService.getPlan(
        userId,
        (req as IReqUser).user?.role as Role,
      );
      if (!plan.categories.includes(String(quest_category ?? "daily"))) {
        return res.status(403).json({
          message: "Pro plan required!.",
          data: { code: "PRO_REQUIRED" },
        });
      }
      const results =
        (await userQuestService.ensureQuestCategoryForUser(
          userId,
          (quest_category as GeneratedQuest["quest_category"]) ?? "daily",
        )) ??
        (await userQuestService.getAllQuests(
          userId,
          (quest_category as GeneratedQuest["quest_category"]) ?? "daily",
        ));
      logger.info(
        { quests: results },
        `Success get all ${quest_category} quests`,
      );

      return res.status(200).json({
        message: `Success get all ${quest_category} quests`,
        data: results,
      });
    } catch (error: any) {
      const status = error.message === "Invalid Id" ? 403 : 400;
      logger.error(
        {
          err: error,
          quest_category,
        },
        `Failed get all quests ${quest_category}`,
      );
      return res.status(status).json({
        message: error.message,
        data: null,
      });
    }
  },
};
