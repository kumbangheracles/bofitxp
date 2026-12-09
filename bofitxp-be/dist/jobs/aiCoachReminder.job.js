"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiCoachReminderJob = void 0;
const aiCoach_service_1 = require("../services/aiCoach.service");
class AiCoachReminderJob {
    constructor(aiCoachService = new aiCoach_service_1.AiCoachService()) {
        this.aiCoachService = aiCoachService;
    }
    start() {
        if (this.intervalId) {
            return;
        }
        void this.run();
        this.intervalId = setInterval(() => {
            void this.run();
        }, 15 * 60 * 1000);
    }
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = undefined;
        }
    }
    async run() {
        try {
            const missed = await this.aiCoachService.processMissedQuestReminders();
            const streakWarnings = await this.aiCoachService.processStreakWarnings();
            return { missed, streakWarnings };
        }
        catch (error) {
            console.error("Failed to process AI coach reminders:", error);
            return [];
        }
    }
}
exports.AiCoachReminderJob = AiCoachReminderJob;
exports.default = new AiCoachReminderJob();
