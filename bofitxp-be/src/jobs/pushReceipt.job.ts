import { PushSenderService } from "../services/pushSender.service";

const RECEIPT_INTERVAL_MS = 5 * 60 * 1000;

export class PushReceiptJob {
  private intervalId?: NodeJS.Timeout;

  constructor(private readonly pushSender = new PushSenderService()) {}

  start() {
    if (this.intervalId) {
      return;
    }

    void this.run();

    this.intervalId = setInterval(() => {
      void this.run();
    }, RECEIPT_INTERVAL_MS);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }
  }

  async run() {
    try {
      return await this.pushSender.processReceipts();
    } catch (error) {
      console.error("Failed to process push receipts:", error);
      return null;
    }
  }
}

export default new PushReceiptJob();
