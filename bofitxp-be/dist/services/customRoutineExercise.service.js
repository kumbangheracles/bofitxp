"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomRoutineExerciseService = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
class CustomRoutineExerciseService {
    /**
     * Ambil custom routine exercise milik user. Jika belum ada, buat default.
     * Memastikan 1 user hanya memiliki 1 custom routine exercise (eksklusif per user).
     */
    async getOrCreate(userId) {
        if (!userId) {
            throw new Error("Invalid user id");
        }
        const existing = await prisma_1.default.customRoutineExercise.findFirst({
            where: { userId },
        });
        if (existing) {
            return existing;
        }
        return prisma_1.default.customRoutineExercise.create({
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
    async getByUser(userId) {
        if (!userId) {
            throw new Error("Invalid user id");
        }
        return prisma_1.default.customRoutineExercise.findFirst({
            where: { userId },
        });
    }
    /**
     * Perbarui nama dan daftar exercise custom routine milik user.
     * Karena `userId` bersifat @unique, selalu menargetkan 1 baris milik user tersebut.
     */
    async updateRoutine(userId, input) {
        if (!userId) {
            throw new Error("Invalid user id");
        }
        const routine = await this.getOrCreate(userId);
        return prisma_1.default.customRoutineExercise.update({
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
    async markCompleted(userId) {
        if (!userId) {
            throw new Error("Invalid user id");
        }
        const routine = await this.getOrCreate(userId);
        return prisma_1.default.customRoutineExercise.update({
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
    async reopen(userId) {
        if (!userId) {
            throw new Error("Invalid user id");
        }
        const routine = await this.getOrCreate(userId);
        return prisma_1.default.customRoutineExercise.update({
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
    async deleteRoutine(userId) {
        if (!userId) {
            throw new Error("Invalid user id");
        }
        const routine = await this.getByUser(userId);
        if (!routine) {
            return null;
        }
        return prisma_1.default.customRoutineExercise.delete({
            where: { id: routine.id },
        });
    }
}
exports.CustomRoutineExerciseService = CustomRoutineExerciseService;
exports.default = new CustomRoutineExerciseService();
