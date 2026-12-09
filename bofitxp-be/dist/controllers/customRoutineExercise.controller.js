"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const customRoutineExercise_service_1 = __importDefault(require("../services/customRoutineExercise.service"));
exports.default = {
    /**
     * Ambil (atau buat default jika belum ada) custom routine exercise milik user login.
     */
    async getOrCreate(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const routine = await customRoutineExercise_service_1.default.getOrCreate(userId);
            return res.status(200).json({
                message: "Custom routine exercise berhasil diambil",
                data: routine,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
    /**
     * Perbarui nama dan daftar exercise custom routine exercise milik user login.
     */
    async update(req, res) {
        try {
            const userId = req.user?.id;
            const { name, exercises } = req.body ?? {};
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const routine = await customRoutineExercise_service_1.default.updateRoutine(userId, {
                name,
                exercises,
            });
            return res.status(200).json({
                message: "Custom routine exercise berhasil diperbarui",
                data: routine,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
    /**
     * Tandai custom routine exercise milik user login sebagai selesai.
     */
    async complete(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const routine = await customRoutineExercise_service_1.default.markCompleted(userId);
            return res.status(200).json({
                message: "Custom routine exercise selesai",
                data: routine,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
    /**
     * Buka kembali custom routine exercise milik user login (hapus tanda selesai).
     */
    async reopen(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const routine = await customRoutineExercise_service_1.default.reopen(userId);
            return res.status(200).json({
                message: "Custom routine exercise dibuka kembali",
                data: routine,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
    /**
     * Hapus custom routine exercise milik user login.
     */
    async remove(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(403).json({
                    message: "Unauthorized",
                    data: null,
                });
            }
            const result = await customRoutineExercise_service_1.default.deleteRoutine(userId);
            return res.status(200).json({
                message: "Custom routine exercise berhasil dihapus",
                data: result,
            });
        }
        catch (error) {
            return res.status(400).json({
                message: error.message,
                data: null,
            });
        }
    },
};
