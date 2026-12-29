import { Response, Request } from "express";
import * as Yup from "yup";
import { planService } from "../services/plan.service";
import subscriptionService, {
  SubscriptionStatusFilter,
} from "../services/subscription.service";
import { SubscriptionSource } from "../generated/prisma/enums";
import {
  subscriptionCreateSchema,
  subscriptionParamsSchema,
  subscriptionUpdateSchema,
} from "../validation/subscription.validation";
import response from "../utils/response";
import logger from "../utils/pino";
const isObjectId = (id: string) => /^[a-f\d]{24}$/i.test(id);

const handleSubscriptionError = (
  res: Response,
  error: unknown,
  fallback: string,
) => {
  if (error instanceof Yup.ValidationError) {
    return res.status(400).json({
      message: error.errors.filter(Boolean).join(", ") || fallback,
      data: null,
    });
  }

  const message = error instanceof Error ? error.message : "";
  if (message === "Subscription not found" || message === "User not found") {
    return res.status(404).json({ message, data: null });
  }
  if (message === "expiresAt must be after startsAt") {
    return res.status(400).json({ message, data: null });
  }

  logger.error({ err: error }, fallback);
  return res.status(500).json({ message: fallback, data: null });
};

const parseSource = (value: unknown): SubscriptionSource | undefined => {
  if (typeof value !== "string" || !value) return undefined;
  if (Object.values(SubscriptionSource).includes(value as SubscriptionSource)) {
    return value as SubscriptionSource;
  }
  throw new Error("INVALID_SOURCE");
};

const parseStatus = (
  value: unknown,
): SubscriptionStatusFilter | undefined => {
  if (value === undefined || value === "") return undefined;
  if (value === "active" || value === "expired") return value;
  throw new Error("INVALID_STATUS");
};

export default {
  async getAll(req: Request, res: Response) {
    try {
      const { page, limit, search, source, status } = req.query;
      let parsedSource: SubscriptionSource | undefined;
      let parsedStatus: SubscriptionStatusFilter | undefined;

      try {
        parsedSource = parseSource(source);
        parsedStatus = parseStatus(status);
      } catch {
        return res.status(400).json({
          message: "source atau status filter tidak valid",
          data: null,
        });
      }

      const { results, pagination } = await subscriptionService.getAll({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        search: typeof search === "string" ? search : undefined,
        source: parsedSource,
        status: parsedStatus,
      });

      return response.pagination(
        res,
        results,
        pagination,
        "Success get subscriptions",
      );
    } catch (error) {
      return handleSubscriptionError(res, error, "Failed get subscriptions");
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = await subscriptionParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      const data = await subscriptionService.getById(id);
      if (!data) {
        return res
          .status(404)
          .json({ message: "Subscription not found", data: null });
      }

      return response.success(res, data, "Success get subscription");
    } catch (error) {
      return handleSubscriptionError(res, error, "Failed get subscription");
    }
  },

  async create(req: Request, res: Response) {
    try {
      const payload = await subscriptionCreateSchema.validate(req.body ?? {}, {
        abortEarly: false,
      });
      const data = await subscriptionService.create({
        userId: payload.userId,
        source: payload.source as SubscriptionSource | undefined,
        startsAt: payload.startsAt,
        expiresAt: payload.expiresAt as Date,
      });

      return response.success(res, data, "Success create subscription");
    } catch (error) {
      return handleSubscriptionError(res, error, "Failed create subscription");
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = await subscriptionParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      const payload = await subscriptionUpdateSchema.validate(req.body ?? {}, {
        abortEarly: false,
      });
      const data = await subscriptionService.update(id, {
        userId: payload.userId,
        source: payload.source as SubscriptionSource | undefined,
        startsAt: payload.startsAt,
        expiresAt: payload.expiresAt,
      });

      return response.success(res, data, "Success update subscription");
    } catch (error) {
      return handleSubscriptionError(res, error, "Failed update subscription");
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const { id } = await subscriptionParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      const data = await subscriptionService.remove(id);

      return response.success(res, data, "Success delete subscription");
    } catch (error) {
      return handleSubscriptionError(res, error, "Failed delete subscription");
    }
  },
  async grant(req: Request, res: Response) {
    const { id } = req.params;
    const days = Number(req.body?.days ?? 30);

    if (!isObjectId(id) || !Number.isInteger(days) || days < 1 || days > 365) {
      return res
        .status(400)
        .json({ message: "Invalid userId and days", data: null });
    }

    try {
      const data = await planService.grantProPlanToUser(id, days);
      logger.info(
        {
          data,
        },
        "Success grant pro by admin",
      );
      return res.status(201).json({ message: "Pro plan granted", data });
    } catch (error: any) {
      const status = error.message === "User not found" ? 404 : 400;

      logger.error(
        {
          error,
          status,
        },
        "Error grant pro by admin",
      );
      return res.status(status).json({ message: error.message, data: null });
    }
  },

  async revoke(req: Request, res: Response) {
    const { id } = req.params;
    if (!isObjectId(id)) {
      return res
        .status(400)
        .json({ message: "userId tidak valid", data: null });
    }
    try {
      const data = await planService.revokeGrantedPro(id);

      logger.info(
        {
          data,
        },
        "Success revoke granted pro",
      );
      return res.status(200).json({ message: "Pro plan revoked", data });
    } catch (error: any) {
      logger.error(
        {
          err: error,
        },
        "Error revoke granted pro",
      );
      return res.status(400).json({ message: error.message, data: null });
    }
  },
};
