"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserQuestService = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
const groq_1 = require("../utils/groq");
const xp_1 = require("../utils/constants/xp");
const pino_1 = __importDefault(require("../utils/pino"));
const streak_service_1 = __importDefault(require("./streak.service"));
class UserQuestService {
    async generateQuestWithAI(userId, config) {
        if (!userId) {
            throw new Error("Invalid user id");
        }
        if (config.total < 1 || config.total > 50) {
            throw new Error("Total quest must be between 1 and 50");
        }
        const user = await prisma_1.default.users.findUnique({
            where: {
                id: userId,
            },
            select: {
                id: true,
                fullName: true,
                level: true,
                xp: true,
                body_weight: true,
                body_height: true,
                body_mass_index: true,
                target_final: true,
            },
        });
        if (!user) {
            throw new Error("User not found");
        }
        if (user.body_mass_index == null) {
            throw new Error("BMI is required!.");
        }
        const groq = (0, groq_1.ensureGroqClient)();
        const completion = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [
                {
                    role: "system",
                    content: `
You are an AI quest generator for BOFITXP.

BOFITXP is a fitness and self-improvement gamification application.

Your job is to generate quests appropriate for the requested quest category.

Available quest types:
${config.quest_type}

Available difficulties:
${config.difficulties.join(", ")}

Quest category:
${config.quest_category}

IMPORTANT RULES:

1. Generate exactly the requested number of quests.
2. Every quest must use one of the allowed difficulties.
3. Do not generate duplicate quests.
4. Quest titles must be written in Indonesian.
5. Quests must be realistic and achievable.
6. Avoid dangerous exercises.
7. Avoid extreme exercise volume.
8. The quest must match its quest type.
9. Consider the user's level when determining difficulty.
10. For special quests, make them significantly more challenging than normal quests.
11. Difficulty must accurately reflect the actual difficulty of the quest.
12. Do not generate XP values. XP rewards are determined by the BOFITXP backend based on difficulty.
`,
                },
                {
                    role: "user",
                    content: `
Generate exactly ${config.total} ${config.quest_category} quests.

User information:

Name: ${user.fullName}
Level: ${user.level ?? 0}
Current XP: ${user.xp ?? 0}
Weight: ${user.body_weight} kg
Height: ${user.body_height} cm
BMI: ${user.body_mass_index}
Final Target: ${user.target_final}

Quest requirements:

Category:
${config.quest_category}

Allowed difficulties:
${config.difficulties.join(", ")}

IMPORTANT GUIDELINES FOR PERSONALIZATION:
- If Final Target is 'weight_loss' or BMI indicates overweight, prioritize cardio, endurance, and calorie-burning quests with safe, joint-friendly volumes (avoid high-impact stress on knees).
- If Final Target is 'muscle_gain', emphasize lifting, progressive resistance, and structured body-weight strength quests.
- Tailor the intensity of the quests strictly to the user's current Level (${user.level ?? 0}) and BMI.

Generate exactly ${config.total} quests.

Do not include XP rewards.
The backend will determine XP based on quest difficulty.

Return only the requested JSON structure.
`,
                },
            ],
            response_format: {
                type: "json_schema",
                json_schema: {
                    name: "generated_quests",
                    schema: {
                        type: "object",
                        properties: {
                            quests: {
                                type: "array",
                                minItems: config.total,
                                maxItems: config.total,
                                items: {
                                    type: "object",
                                    properties: {
                                        title: {
                                            type: "string",
                                        },
                                        quest_type: {
                                            type: "string",
                                            enum: [
                                                "cardio",
                                                "lifting",
                                                "thinking",
                                                "meditating",
                                                "unknown",
                                            ],
                                        },
                                        difficulty: {
                                            type: "string",
                                            enum: config.difficulties,
                                        },
                                    },
                                    required: ["title", "quest_type", "difficulty"],
                                    additionalProperties: false,
                                },
                            },
                        },
                        required: ["quests"],
                        additionalProperties: false,
                    },
                },
            },
            temperature: 0.8,
            include_reasoning: false,
        });
        const content = completion.choices[0]?.message?.content;
        if (!content) {
            throw new Error("AI failed to generate quests");
        }
        let generatedData;
        try {
            generatedData = JSON.parse(content);
        }
        catch {
            throw new Error("AI returned invalid JSON");
        }
        if (!generatedData.quests) {
            throw new Error("Invalid AI response");
        }
        if (generatedData.quests.length !== config.total) {
            throw new Error(`AI generated ${generatedData.quests.length} quests instead of ${config.total}`);
        }
        /*
         * Validate hasil AI sekali lagi
         * Jangan hanya mengandalkan prompt/schema.
         */
        for (const quest of generatedData.quests) {
            if (!config.difficulties.includes(quest.difficulty)) {
                throw new Error(`Invalid difficulty generated: ${quest.difficulty}`);
            }
        }
        /*
         * Create Quest + UserQuest
         */
        const createdQuests = await prisma_1.default.$transaction(generatedData.quests.map((quest) => prisma_1.default.quests.create({
            data: {
                title: quest.title,
                quest_type: quest.quest_type,
                difficulty: quest.difficulty,
                xp_reward: xp_1.XP_REWARD[quest.difficulty],
                quest_category: config.quest_category,
                userQuests: {
                    create: {
                        userId,
                    },
                },
            },
            include: {
                userQuests: true,
            },
        })));
        return {
            message: `${createdQuests.length} ${config.quest_category} quests successfully generated`,
            type: config.quest_category,
            total: createdQuests.length,
            quests: createdQuests,
        };
    }
    async generateQuestsDaily(userId, total = 5) {
        const allDailyQuests = await this.getAllQuests(userId, "daily");
        const mappingQuestId = allDailyQuests.map((item) => item.questId);
        await prisma_1.default.userQuest.deleteMany({
            where: {
                userId,
                questId: {
                    in: mappingQuestId,
                },
            },
        });
        return this.generateQuestWithAI(userId, {
            total,
            quest_category: "daily",
            difficulties: ["easy", "medium", "hard"],
            minXp: 10,
            maxXp: 120,
        });
    }
    async generateQuestsWeekly(userId, total = 3) {
        const allWeeklyQuest = await this.getAllQuests(userId, "weekly");
        const mappingQuestId = allWeeklyQuest.map((item) => item.questId);
        await prisma_1.default.userQuest.deleteMany({
            where: {
                userId,
                questId: {
                    in: mappingQuestId,
                },
            },
        });
        return this.generateQuestWithAI(userId, {
            total,
            quest_category: "weekly",
            difficulties: ["medium", "hard"],
            minXp: 100,
            maxXp: 500,
        });
    }
    async generateQuestsSpecial(userId, total = 2) {
        const allSpecialQuest = await this.getAllQuests(userId, "special");
        const mappingQuestId = allSpecialQuest.map((item) => item.questId);
        await prisma_1.default.userQuest.deleteMany({
            where: {
                userId,
                questId: {
                    in: mappingQuestId,
                },
            },
        });
        return this.generateQuestWithAI(userId, {
            total,
            quest_category: "special",
            difficulties: ["hard"],
            minXp: 600,
            maxXp: 1000,
        });
    }
    shouldRegenerateQuestCategory(quests, category, now = new Date()) {
        if (category === "special")
            return false;
        if (!quests.length)
            return true;
        const validDates = quests
            .map((item) => {
            const value = item.createdAt;
            if (!value)
                return null;
            const date = new Date(value);
            return Number.isNaN(date.getTime()) ? null : date;
        })
            .filter((date) => !!date);
        if (!validDates.length)
            return true;
        const latestCreatedAt = validDates.reduce((latest, date) => (date > latest ? date : latest), validDates[0]);
        if (category === "daily") {
            const startOfToday = new Date(now);
            startOfToday.setHours(0, 0, 0, 0);
            return latestCreatedAt.getTime() < startOfToday.getTime();
        }
        const startOfWeek = new Date(now);
        const dayIndex = (startOfWeek.getDay() + 6) % 7;
        startOfWeek.setDate(startOfWeek.getDate() - dayIndex);
        startOfWeek.setHours(0, 0, 0, 0);
        return latestCreatedAt.getTime() < startOfWeek.getTime();
    }
    async ensureQuestCategoryForUser(userId, category) {
        if (!userId || (category !== "daily" && category !== "weekly")) {
            return null;
        }
        const currentQuests = await this.getAllQuests(userId, category);
        if (!this.shouldRegenerateQuestCategory(currentQuests.map((item) => ({
            createdAt: item.quest?.createdAt ?? item.createdAt,
        })), category)) {
            return currentQuests;
        }
        if (category === "daily") {
            await this.generateQuestsDaily(userId, 5);
        }
        if (category === "weekly") {
            await this.generateQuestsWeekly(userId, 3);
        }
        return this.getAllQuests(userId, category);
    }
    getQuestXpReward(difficulty) {
        return xp_1.XP_REWARD[difficulty];
    }
    resolveQuestEvent({ userLevel, recentCompletedCount = 0, questDifficulty, questCategory, lastQuestCompletedAt, }) {
        const now = new Date();
        const oneDayMs = 24 * 60 * 60 * 1000;
        const hasGap = lastQuestCompletedAt &&
            now.getTime() - new Date(lastQuestCompletedAt).getTime() > oneDayMs;
        const comboCount = hasGap ? 0 : Math.max(0, recentCompletedCount);
        const comboTriggered = comboCount >= 3;
        const comboMultiplier = comboTriggered ? 2 : 1;
        const requiredLevelByDifficulty = {
            easy: 1,
            medium: 2,
            hard: 4,
            unknown: 1,
        };
        const requiredLevelByCategory = {
            daily: 1,
            weekly: 3,
            special: 5,
            unknown: 1,
        };
        const challengeTriggered = (questCategory === "weekly" &&
            (userLevel ?? 0) < requiredLevelByCategory.weekly) ||
            (questCategory === "special" &&
                (userLevel ?? 0) < requiredLevelByCategory.special) ||
            (questDifficulty === "hard" &&
                (userLevel ?? 0) < requiredLevelByDifficulty.hard);
        const challengeMultiplier = challengeTriggered ? 3 : 1;
        const title = comboTriggered
            ? "🔥 Combo Streak x2"
            : challengeTriggered
                ? "⚡ Challenge Boost x3"
                : "";
        const subtitle = comboTriggered
            ? `3 quest daily berturut-turut aktif • bonus +${comboMultiplier}x`
            : challengeTriggered
                ? `Quest challenge aktif • bonus +${challengeMultiplier}x untuk quest berikutnya`
                : "";
        const toast = title
            ? {
                title,
                subtitle,
                type: comboTriggered ? "success" : "info",
            }
            : null;
        return {
            streak: {
                triggered: comboTriggered,
                currentCombo: comboCount,
                threshold: 3,
                multiplier: comboMultiplier,
                resetsIn24Hours: true,
            },
            challenge: {
                triggered: challengeTriggered,
                multiplier: challengeMultiplier,
                reason: questCategory === "special"
                    ? "special quest beyond user capability"
                    : questCategory === "weekly"
                        ? "weekly quest beyond user capability"
                        : "hard quest beyond user capability",
            },
            toast,
        };
    }
    async finishedQuest(id, userId, questId) {
        if (!id || !userId || !questId) {
            throw new Error("Invalid id");
        }
        const userQuest = await prisma_1.default.userQuest.findFirst({
            where: {
                id,
                userId,
                questId,
            },
            include: {
                quest: true,
            },
        });
        if (!userQuest) {
            throw new Error("Quest not found");
        }
        if (userQuest.is_finished) {
            throw new Error("Quest already completed");
        }
        const at = new Date();
        return prisma_1.default.$transaction(async (tx) => {
            const finishedQuest = await tx.userQuest.update({
                where: { id: userQuest.id },
                data: { is_finished: true, finishedAt: at },
                include: { quest: true },
            });
            const xpReward = this.getQuestXpReward(finishedQuest.quest.difficulty);
            const lastCompletedQuest = await tx.userQuest.findFirst({
                where: { userId, is_finished: true },
                orderBy: { finishedAt: "desc" },
            });
            const oneDayAgo = new Date(at);
            oneDayAgo.setDate(oneDayAgo.getDate() - 1);
            const recentCompletedCount = await tx.userQuest.count({
                where: {
                    userId,
                    is_finished: true,
                    finishedAt: { gte: oneDayAgo },
                    quest: { quest_category: "daily" },
                },
            });
            const currentUser = await tx.users.findUnique({
                where: { id: userId },
                select: { level: true, xp: true, streak: true },
            });
            if (!currentUser)
                throw new Error("User not found");
            const event = this.resolveQuestEvent({
                userLevel: currentUser.level ?? 0,
                recentCompletedCount,
                questDifficulty: finishedQuest.quest.difficulty,
                questCategory: finishedQuest.quest.quest_category,
                lastQuestCompletedAt: lastCompletedQuest?.finishedAt ?? null,
            });
            const comboBonus = event.streak.triggered
                ? xpReward * (event.streak.multiplier - 1)
                : 0;
            const challengeBonus = event.challenge.triggered
                ? xpReward * (event.challenge.multiplier - 1)
                : 0;
            const finalXpBonus = comboBonus + challengeBonus;
            const streakResult = await streak_service_1.default.recordActivity(userId, at, tx);
            const userAfterStreak = await tx.users.findUnique({
                where: { id: userId },
                select: { xp: true },
            });
            if (!userAfterStreak)
                throw new Error("User not found");
            const questXp = xpReward + finalXpBonus;
            const totalXp = (userAfterStreak.xp ?? 0) + questXp;
            const currentLevel = this.calculateLevel(totalXp);
            const levelUp = currentLevel > (currentUser.level ?? 0);
            await tx.users.update({
                where: { id: userId },
                data: { xp: totalXp, level: currentLevel },
            });
            return {
                quest: finishedQuest,
                xp: {
                    gained: questXp,
                    total: totalXp,
                    level: currentLevel,
                    levelUp,
                },
                streak: {
                    ...event.streak,
                    current: streakResult.streak,
                    longest: streakResult.longestStreak,
                    freezes: streakResult.streakFreezes,
                    milestoneXp: streakResult.milestoneXp,
                    milestone: streakResult.milestone,
                },
                challenge: event.challenge,
                event,
            };
        });
    }
    calculateLevel(xp) {
        let level = 0;
        while (xp >= this.getLevelThreshold(level + 1)) {
            level++;
        }
        return level;
    }
    getLevelThreshold(level) {
        if (level <= 0)
            return 0;
        return Math.floor(100 * Math.pow(level, 1.35));
    }
    async addXp(userId, amount) {
        const user = await prisma_1.default.users.findUnique({
            where: {
                id: userId,
            },
        });
        if (!user) {
            throw new Error("User not found");
        }
        const currentXp = user.xp ?? 0;
        const currentLevel = user.level ?? 0;
        const newXp = currentXp + amount;
        const newLevel = this.calculateLevel(newXp);
        const levelUp = newLevel > currentLevel;
        const updatedUser = await prisma_1.default.users.update({
            where: {
                id: userId,
            },
            data: {
                xp: newXp,
                level: newLevel,
            },
        });
        pino_1.default.info({ message: "Success add xp", updatedUser });
        return {
            user: updatedUser,
            xpGained: amount,
            levelUp,
            previousLevel: currentLevel,
            currentLevel: newLevel,
        };
    }
    //   async generateQuests(userId: UserQuest["userId"], total: number = 5) {
    //     if (!userId) {
    //       throw new Error("Invalid user id");
    //     }
    //     if (total < 1 || total > 50) {
    //       throw new Error("Total quest must be between 1 and 50");
    //     }
    //     /*
    //      * 1. Cari user
    //      */
    //     const user = await prisma.users.findUnique({
    //       where: {
    //         id: userId,
    //       },
    //       select: {
    //         id: true,
    //         fullName: true,
    //         level: true,
    //         xp: true,
    //         body_weight: true,
    //         body_height: true,
    //         body_mass_index: true,
    //       },
    //     });
    //     if (!user) {
    //       throw new Error("User not found");
    //     }
    //     /*
    //      * 2. Generate quest menggunakan Groq
    //      */
    //     const completion = await groq.chat.completions.create({
    //       model: "openai/gpt-oss-20b",
    //       messages: [
    //         {
    //           role: "system",
    //           content: `
    // You are an AI quest generator for a fitness and self-improvement gamification application called BOFITXP.
    // Your job is to generate quests that help users improve:
    // - physical fitness
    // - strength
    // - cardiovascular health
    // - mental focus
    // - meditation
    // - healthy habits
    // Available quest types:
    // - cardio
    // - lifting
    // - thinking
    // - meditating
    // - unknown
    // Available difficulties:
    // - easy
    // - medium
    // - hard
    // XP reward rules:
    // - easy: 10 - 30 XP
    // - medium: 31 - 70 XP
    // - hard: 71 - 120 XP
    // Important rules:
    // - Every quest must be realistic.
    // - Every quest must be achievable.
    // - Avoid dangerous exercises.
    // - Avoid extreme exercise volumes.
    // - Titles must clearly describe what the user needs to do.
    // - Do not generate duplicate quests.
    // - Use Indonesian language for quest titles.
    // `,
    //         },
    //         {
    //           role: "user",
    //           content: `
    // Generate exactly ${total} quests for this user.
    // User information:
    // Name: ${user.fullName}
    // Level: ${user.level ?? 0}
    // Current XP: ${user.xp ?? 0}
    // Weight: ${user.body_weight} kg
    // Height: ${user.body_height} cm
    // BMI: ${user.body_mass_index}
    // Generate a balanced combination of:
    // - cardio
    // - lifting
    // - thinking
    // - meditating
    // Adjust difficulty based primarily on the user's level.
    // Return exactly ${total} quests.
    // `,
    //         },
    //       ],
    //       response_format: {
    //         type: "json_schema",
    //         json_schema: {
    //           name: "generated_quests",
    //           schema: {
    //             type: "object",
    //             properties: {
    //               quests: {
    //                 type: "array",
    //                 minItems: total,
    //                 maxItems: total,
    //                 items: {
    //                   type: "object",
    //                   properties: {
    //                     title: {
    //                       type: "string",
    //                     },
    //                     quest_type: {
    //                       type: "string",
    //                       enum: [
    //                         "cardio",
    //                         "lifting",
    //                         "thinking",
    //                         "meditating",
    //                         "unknown",
    //                       ],
    //                     },
    //                     difficulty: {
    //                       type: "string",
    //                       enum: ["easy", "medium", "hard"],
    //                     },
    //                     xp_reward: {
    //                       type: "integer",
    //                       minimum: 10,
    //                       maximum: 120,
    //                     },
    //                   },
    //                   required: ["title", "quest_type", "difficulty", "xp_reward"],
    //                   additionalProperties: false,
    //                 },
    //               },
    //             },
    //             required: ["quests"],
    //             additionalProperties: false,
    //           },
    //         },
    //       },
    //       temperature: 0.8,
    //       include_reasoning: false,
    //     });
    //     /*
    //      * 3. Ambil response AI
    //      */
    //     const content = completion.choices[0]?.message?.content;
    //     if (!content) {
    //       throw new Error("AI failed to generate quests");
    //     }
    //     /*
    //      * 4. Parse JSON
    //      */
    //     const generatedData = JSON.parse(content) as GeneratedQuestResponse;
    //     if (!generatedData.quests) {
    //       throw new Error("Invalid AI response");
    //     }
    //     if (generatedData.quests.length !== total) {
    //       throw new Error(
    //         `AI generated ${generatedData.quests.length} quests instead of ${total}`,
    //       );
    //     }
    //     /*
    //      * 5. Buat Quest + hubungkan ke User
    //      */
    //     const createdQuests = await Promise.all(
    //       generatedData.quests.map(async (quest) => {
    //         const createdQuest = await prisma.quests.create({
    //           data: {
    //             title: quest.title,
    //             quest_type: quest.quest_type,
    //             difficulty: quest.difficulty,
    //             xp_reward: quest.xp_reward,
    //             userQuests: {
    //               create: {
    //                 userId,
    //               },
    //             },
    //           },
    //           include: {
    //             userQuests: true,
    //           },
    //         });
    //         return createdQuest;
    //       }),
    //     );
    //     return {
    //       message: `${createdQuests.length} quests successfully generated`,
    //       total: createdQuests.length,
    //       quests: createdQuests,
    //     };
    //   }
    async getAllQuests(id, quest_category) {
        if (!id) {
            throw new Error("Invalid id");
        }
        const quests = await prisma_1.default.userQuest.findMany({
            where: {
                userId: id,
                quest: {
                    quest_category,
                },
            },
            include: {
                quest: true,
            },
        });
        return quests;
    }
}
exports.UserQuestService = UserQuestService;
