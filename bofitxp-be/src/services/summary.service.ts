import { Prisma } from "../generated/prisma/client";
import prisma from "../utils/prisma";
import { formatDateInTimezone } from "./streak.service";
import { WeeklySummary } from "../types/summary.type";

export class SummaryService {
  /**
   * Mengubah string tanggal "YYYY-MM-DD" (di timezone user) menjadi Date
   * yang mewakili 00:00:00 hari tersebut dalam timezone user, dikembalikan sebagai UTC instant.
   */
  private startOfDayUtc(dateStr: string, timezone: string): Date {
    const [y, m, d] = dateStr.split("-").map(Number);
    let utc = Date.UTC(y, m - 1, d);
    let test = new Date(utc);
    const dir =
      formatDateInTimezone(test, timezone) < dateStr ? 1 : -1;
    while (
      formatDateInTimezone(test, timezone) !== dateStr &&
      Math.abs(dir) <= 48
    ) {
      utc += dir * 3600000; // 1 jam
      test = new Date(utc);
    }
    return test;
  }

  /**
   * Menambah jumlah hari pada tanggal "YYYY-MM-DD" dan mengembalikan string baru.
   * Date arithmetic dilakukan di UTC untuk menghindari masalah DST.
   */
  private addDays(dateStr: string, days: number): string {
    const [y, m, d] = dateStr.split("-").map(Number);
    const result = new Date(Date.UTC(y, m - 1, d + days));
    return formatDateInTimezone(result, "UTC");
  }

  async getWeeklySummary(userId: string, weekStart: string) {
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: { timezone: true, streak: true },
    });
    if (!user) throw new Error("User not found");

    const timezone = user.timezone || "Asia/Jakarta";

    // weekStart tidak boleh di masa depan (berdasarkan tanggal hari ini di tz user)
    const today = formatDateInTimezone(new Date(), timezone);
    if (weekStart > today) {
      throw new Error("weekStart tidak boleh di masa depan");
    }

    const weekEnd = this.addDays(weekStart, 6);

    // Rentang UTC untuk query database (start of weekStart s.d. start of weekEnd+1, exclusive)
    const startUtc = this.startOfDayUtc(weekStart, timezone);
    const endUtc = this.startOfDayUtc(this.addDays(weekStart, 7), timezone);

    // Ambil sesi workout dalam minggu ini
    const sessions = await prisma.workoutSession.findMany({
      where: {
        userId,
        endedAt: { gte: startUtc, lt: endUtc },
      },
    });

    // Ambil quest yang selesai dalam minggu ini
    const quests = await prisma.userQuest.findMany({
      where: {
        userId,
        is_finished: true,
        finishedAt: { gte: startUtc, lt: endUtc },
      },
    });

    // Hitung agregat sesi
    const totalVolumeKg = sessions.reduce(
      (sum, s) => sum + Number(s.totalVolumeKg || 0),
      0,
    );
    const totalDurationSec = sessions.reduce(
      (sum, s) => sum + Number(s.durationSec || 0),
      0,
    );
    const xpEarned = sessions.reduce(
      (sum, s) => sum + Number(s.xpEarned || 0),
      0,
    );

    // Hari aktif = tanggal unik dari sesi dan quest (di tz user)
    const activeDays = new Set<string>();
    for (const session of sessions) {
      activeDays.add(formatDateInTimezone(session.endedAt, timezone));
    }
    for (const quest of quests) {
      if (quest.finishedAt) {
        activeDays.add(formatDateInTimezone(quest.finishedAt, timezone));
      }
    }

    // PR baru yang dicapai dalam minggu ini
    const newPRs = await prisma.personalRecord.findMany({
      where: {
        userId,
        achievedAt: { gte: startUtc, lt: endUtc },
      },
    });

    // Perbandingan dengan minggu sebelumnya
    const prevWeekStart = this.addDays(weekStart, -7);
    const prevStartUtc = this.startOfDayUtc(prevWeekStart, timezone);
    const prevEndUtc = this.startOfDayUtc(weekStart, timezone); // exclusive: start of current week

    const prevSessions = await prisma.workoutSession.findMany({
      where: {
        userId,
        endedAt: { gte: prevStartUtc, lt: prevEndUtc },
      },
      select: { totalVolumeKg: true, id: true },
    });

    const prevSessionsCount = prevSessions.length;
    const prevVolume = prevSessions.reduce(
      (sum, s) => sum + Number(s.totalVolumeKg || 0),
      0,
    );

    const sessionsDelta = sessions.length - prevSessionsCount;
    const volumeDeltaPct =
      prevVolume > 0
        ? ((totalVolumeKg - prevVolume) / prevVolume) * 100
        : null;

    const result: WeeklySummary = {
      weekStart,
      weekEnd,
      sessions: sessions.length,
      activeDays: activeDays.size,
      totalVolumeKg,
      totalDurationSec,
      questsCompleted: quests.length,
      xpEarned,
      newPRs: newPRs.map((pr) => ({
        exerciseId: pr.exerciseId,
        type: pr.type,
        value: Number(pr.value),
      })),
      vsPreviousWeek: {
        sessionsDelta,
        volumeDeltaPct,
      },
      streak: {
        current: user.streak ?? 0,
      },
    };

    return result;
  }
}

export default new SummaryService();