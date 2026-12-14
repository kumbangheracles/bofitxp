import {
  Expo,
  ExpoPushMessage,
  ExpoPushReceipt,
  ExpoPushTicket,
} from "expo-server-sdk";
import prisma from "../utils/prisma";
import pushDeviceService, {
  PushDeviceService,
} from "./pushDevice.service";

export interface PushSenderClient {
  chunkPushNotifications(messages: ExpoPushMessage[]): ExpoPushMessage[][];
  sendPushNotificationsAsync(messages: ExpoPushMessage[]): Promise<ExpoPushTicket[]>;
  chunkPushNotificationReceiptIds(ids: string[]): string[][];
  getPushNotificationReceiptsAsync(
    ids: string[],
  ): Promise<Record<string, ExpoPushReceipt>>;
}

export interface PushTarget {
  userId: string;
  deviceId: string;
  expoPushToken: string;
}

export interface PushPayload {
  title: string;
  body: string;
  code?: string;
  channelId?: string;
  data?: Record<string, unknown>;
}

export interface PushSendResult {
  sent: number;
  failed: number;
  skipped: number;
}

export interface PushReceiptResult {
  checked: number;
  failed: number;
  disabledTokens: number;
}

const RECEIPT_DELAY_MS = 15 * 60 * 1000;
const RECEIPT_BATCH_SIZE = 100;

export class PushSenderService {
  constructor(
    private readonly client: PushSenderClient = new Expo(),
    private readonly devices: PushDeviceService = pushDeviceService,
  ) {}

  async sendToUser(
    userId: string,
    payload: PushPayload,
  ): Promise<PushSendResult> {
    const devices = await this.devices.listActive(userId);
    return this.sendToDevices(devices, payload);
  }

  async sendToDevices(
    targets: PushTarget[],
    payload: PushPayload,
  ): Promise<PushSendResult> {
    const result: PushSendResult = { sent: 0, failed: 0, skipped: 0 };

    const validTargets: PushTarget[] = [];
    const messages: ExpoPushMessage[] = [];

    for (const target of targets) {
      if (!Expo.isExpoPushToken(target.expoPushToken)) {
        result.skipped += 1;
        continue;
      }

      validTargets.push(target);
      messages.push({
        to: target.expoPushToken,
        title: payload.title,
        body: payload.body,
        sound: "default",
        channelId: payload.channelId,
        data: {
          ...payload.data,
          ...(payload.code ? { code: payload.code } : {}),
        },
      });
    }

    if (messages.length === 0) {
      return result;
    }

    const messageChunks = this.client.chunkPushNotifications(messages);
    let offset = 0;

    for (const chunk of messageChunks) {
      const chunkTargets = validTargets.slice(offset, offset + chunk.length);
      offset += chunk.length;

      let tickets: ExpoPushTicket[] = [];
      try {
        tickets = await this.client.sendPushNotificationsAsync(chunk);
      } catch {
        result.failed += chunk.length;
        continue;
      }

      for (let index = 0; index < chunkTargets.length; index += 1) {
        const target = chunkTargets[index];
        const ticket = tickets[index];
        if (!target || !ticket) {
          result.failed += 1;
          continue;
        }

        if (ticket.status === "error") {
          result.failed += 1;
          if (ticket.details?.error === "DeviceNotRegistered") {
            await this.devices.disableByToken(target.expoPushToken);
          }
          continue;
        }

        result.sent += 1;

        await prisma.pushTicket.create({
          data: {
            userId: target.userId,
            deviceId: target.deviceId,
            expoPushToken: target.expoPushToken,
            ticketId: ticket.id,
            status: "ok",
            code: payload.code ?? null,
          },
        });
      }
    }

    return result;
  }

  async processReceipts(): Promise<PushReceiptResult> {
    const result: PushReceiptResult = {
      checked: 0,
      failed: 0,
      disabledTokens: 0,
    };

    const threshold = new Date(Date.now() - RECEIPT_DELAY_MS);

    const pending = await prisma.pushTicket.findMany({
      where: { status: "ok", checkedAt: null, createdAt: { lte: threshold } },
      take: RECEIPT_BATCH_SIZE,
    });

    if (pending.length === 0) {
      return result;
    }

    const ticketIds = pending.map((ticket) => ticket.ticketId);
    const chunks = this.client.chunkPushNotificationReceiptIds(ticketIds);

    for (const chunk of chunks) {
      let receipts: Record<string, ExpoPushReceipt> = {};
      try {
        receipts = await this.client.getPushNotificationReceiptsAsync(chunk);
      } catch {
        continue;
      }

      for (const ticketId of chunk) {
        const receipt = receipts[ticketId];
        if (!receipt) {
          continue;
        }

        const ticket = pending.find((row) => row.ticketId === ticketId);
        if (!ticket) {
          continue;
        }

        result.checked += 1;

        if (receipt.status === "error") {
          result.failed += 1;
          await prisma.pushTicket.update({
            where: { ticketId },
            data: {
              status: "error",
              errorCode: receipt.details?.error ?? null,
              checkedAt: new Date(),
            },
          });

          if (receipt.details?.error === "DeviceNotRegistered") {
            result.disabledTokens += 1;
            await this.devices.disableByToken(ticket.expoPushToken);
          }
          continue;
        }

        await prisma.pushTicket.update({
          where: { ticketId },
          data: { checkedAt: new Date() },
        });
      }
    }

    return result;
  }
}

export default new PushSenderService();
