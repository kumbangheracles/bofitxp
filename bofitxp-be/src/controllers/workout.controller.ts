import { Request, Response } from "express";
import { IReqUser } from "../middlewares/auth.middleware";
import workoutService from "../services/workout.service";
import response from "../utils/response";

export default {
  async createSession(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const result = await workoutService.createSession(userId, req.body);
      return response.success(res, result, "Workout session saved");
    } catch (error) {
      return response.error(res, error, "Failed to save workout session");
    }
  },

  async listSessions(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 20);
      const result = await workoutService.listSessions(userId, page, limit);
      return response.pagination(
        res,
        result.sessions,
        {
          totalPages: result.totalPages,
          current: page,
          limit,
          total: result.total,
        },
        "Workout history fetched",
      );
    } catch (error) {
      return response.error(res, error, "Failed to fetch workout history");
    }
  },

  async getSession(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const session = await workoutService.getSession(userId, req.params.id);
      if (!session)
        return response.error(
          res,
          new Error("Session not found"),
          "Session not found",
        );
      return response.success(res, session, "Workout session fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch workout session");
    }
  },

  async deleteSession(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      await workoutService.deleteSession(userId, req.params.id);
      return response.success(res, null, "Workout session deleted");
    } catch (error) {
      return response.error(res, error, "Failed to delete workout session");
    }
  },

  async lastPerformance(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const result = await workoutService.getLastPerformance(
        userId,
        req.params.exerciseId,
      );
      return response.success(res, result, "Last performance fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch last performance");
    }
  },

  async progress(req: Request, res: Response) {
    try {
      const userId = (req as IReqUser).user?.id;
      if (!userId) return response.unauthorized(res);
      const range =
        req.query.range === "90d" || req.query.range === "all"
          ? req.query.range
          : "30d";
      const result = await workoutService.getProgress(
        userId,
        req.params.exerciseId,
        range,
      );
      return response.success(res, result, "Exercise progress fetched");
    } catch (error) {
      return response.error(res, error, "Failed to fetch exercise progress");
    }
  },
};
