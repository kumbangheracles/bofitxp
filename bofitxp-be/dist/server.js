"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const aiCoachReminder_job_1 = require("./jobs/aiCoachReminder.job");
const pino_1 = __importDefault(require("./utils/pino"));
const PORT = process.env.PORT || 3000;
const aiCoachReminderJob = new aiCoachReminder_job_1.AiCoachReminderJob();
app_1.default.listen(Number(PORT), "0.0.0.0", () => {
    aiCoachReminderJob.start();
    pino_1.default.info(`Server is running on port ${PORT}`);
});
