import app from "./app";
import { AiCoachReminderJob } from "./jobs/aiCoachReminder.job";
import { PushReceiptJob } from "./jobs/pushReceipt.job";
import logger from "./utils/pino";

const PORT = process.env.PORT || 3000;
const aiCoachReminderJob = new AiCoachReminderJob();
const pushReceiptJob = new PushReceiptJob();

app.listen(Number(PORT), "0.0.0.0", () => {
  aiCoachReminderJob.start();
  pushReceiptJob.start();
  logger.info(`Server is running on port ${PORT}`);
});
