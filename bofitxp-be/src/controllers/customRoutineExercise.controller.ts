import { Request, Response } from "express";
import customRoutineExerciseService from "../services/customRoutineExercise.service";
import { IReqUser } from "../middlewares/auth.middleware";

export default {
  /**
   * Ambil (atau buat default jika belum ada) custom routine exercise milik user login.
   */
  async getOrCreate(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;

      if (!userId) {
        return res.status(403).json({
          message: "Unauthorized",
          data: null,
        });
      }

      const routine = await customRoutineExerciseService.getOrCreate(userId);

      return res.status(200).json({
        message: "Custom routine exercise berhasil diambil",
        data: routine,
      });
    } catch (error: any) {
      return res.status(400).json({
        message: error.message,
        data: null,
      });
    }
  },

  /**
   * Perbarui nama dan daftar exercise custom routine exercise milik user login.
   */
  async update(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      const { name, exercises } = req.body ?? {};

      if (!userId) {
        return res.status(403).json({
          message: "Unauthorized",
          data: null,
        });
      }

      const routine = await customRoutineExerciseService.updateRoutine(userId, {
        name,
        exercises,
      });

      return res.status(200).json({
        message: "Custom routine exercise berhasil diperbarui",
        data: routine,
      });
    } catch (error: any) {
      return res.status(400).json({
        message: error.message,
        data: null,
      });
    }
  },

  /**
   * Tandai custom routine exercise milik user login sebagai selesai.
   */
  async complete(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;

      if (!userId) {
        return res.status(403).json({
          message: "Unauthorized",
          data: null,
        });
      }

      const routine = await customRoutineExerciseService.markCompleted(userId);

      return res.status(200).json({
        message: "Custom routine exercise selesai",
        data: routine,
      });
    } catch (error: any) {
      return res.status(400).json({
        message: error.message,
        data: null,
      });
    }
  },

  /**
   * Buka kembali custom routine exercise milik user login (hapus tanda selesai).
   */
  async reopen(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;

      if (!userId) {
        return res.status(403).json({
          message: "Unauthorized",
          data: null,
        });
      }

      const routine = await customRoutineExerciseService.reopen(userId);

      return res.status(200).json({
        message: "Custom routine exercise dibuka kembali",
        data: routine,
      });
    } catch (error: any) {
      return res.status(400).json({
        message: error.message,
        data: null,
      });
    }
  },

  /**
   * Hapus custom routine exercise milik user login.
   */
  async remove(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;

      if (!userId) {
        return res.status(403).json({
          message: "Unauthorized",
          data: null,
        });
      }

      const result = await customRoutineExerciseService.deleteRoutine(userId);

      return res.status(200).json({
        message: "Custom routine exercise berhasil dihapus",
        data: result,
      });
    } catch (error: any) {
      return res.status(400).json({
        message: error.message,
        data: null,
      });
    }
  },
};
