import { Prisma } from "../generated/prisma/client";
import prisma from "../utils/prisma";

export type CustomRoutineExerciseInput = {
  name?: string;
  exercises?: Prisma.InputJsonValue;
};

export class CustomRoutineExerciseService {
  /**
   * Ambil custom routine exercise milik user. Jika belum ada, buat default.
   * Memastikan 1 user hanya memiliki 1 custom routine exercise (eksklusif per user).
   */
  async getOrCreate(userId: string) {
    if (!userId) {
      throw new Error("Invalid user id");
    }

    const existing = await prisma.customRoutineExercise.findFirst({
      where: { userId },
    });

    if (existing) {
      return existing;
    }

    return prisma.customRoutineExercise.create({
      data: {
        userId,
        name: "Custom Routine",
        exercises: [],
      },
    });
  }

  /**
   * Ambil custom routine exercise milik user tanpa membuat baru.
   */
  async getByUser(userId: string) {
    if (!userId) {
      throw new Error("Invalid user id");
    }

    return prisma.customRoutineExercise.findFirst({
      where: { userId },
    });
  }

  /**
   * Perbarui nama dan daftar exercise custom routine milik user.
   * Karena `userId` bersifat @unique, selalu menargetkan 1 baris milik user tersebut.
   */
  async updateRoutine(userId: string, input: CustomRoutineExerciseInput) {
    if (!userId) {
      throw new Error("Invalid user id");
    }

    const routine = await this.getOrCreate(userId);

    return prisma.customRoutineExercise.update({
      where: { id: routine.id },
      data: {
        name: input.name ?? routine.name,
        exercises: input.exercises ?? (routine.exercises ?? []),
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Tandai custom routine milik user sebagai selesai.
   */
  async markCompleted(userId: string) {
    if (!userId) {
      throw new Error("Invalid user id");
    }

    const routine = await this.getOrCreate(userId);

    return prisma.customRoutineExercise.update({
      where: { id: routine.id },
      data: {
        completedAt: new Date(),
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Buka kembali custom routine milik user (hapus tanda selesai).
   */
  async reopen(userId: string) {
    if (!userId) {
      throw new Error("Invalid user id");
    }

    const routine = await this.getOrCreate(userId);

    return prisma.customRoutineExercise.update({
      where: { id: routine.id },
      data: {
        completedAt: null,
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Hapus custom routine milik user.
   */
  async deleteRoutine(userId: string) {
    if (!userId) {
      throw new Error("Invalid user id");
    }

    const routine = await this.getByUser(userId);

    if (!routine) {
      return null;
    }

    return prisma.customRoutineExercise.delete({
      where: { id: routine.id },
    });
  }
}

export default new CustomRoutineExerciseService();
