import { Request, Response } from "express";
import faqService from "../services/faq.service";
import response from "../utils/response";
import {
  faqParamsSchema,
  faqStatusSchema,
  faqUpdateValidateSchema,
  faqValidateSchema,
} from "../validation/faq.validation";

const parseStatus = (value: unknown): boolean | undefined => {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
};

const notFound = (res: Response, message: string) =>
  res.status(404).json({ meta: { status: 404, message }, data: null });

const handleFaqError = (res: Response, error: unknown, fallback: string) => {
  if (error instanceof Error && error.message === "FAQ not found") {
    return notFound(res, error.message);
  }
  return response.error(res, error, fallback);
};

export default {
  async getAll(req: Request, res: Response) {
    try {
      const { page, limit, search, status } = req.query;

      const { results, pagination } = await faqService.getAll({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        search: typeof search === "string" ? search : undefined,
        status: parseStatus(status),
      });

      return response.pagination(res, results, pagination, "Success get faqs");
    } catch (error) {
      return response.error(res, error, "Failed get faqs");
    }
  },

  async getById(req: Request, res: Response) {
    try {
      const { id } = await faqParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      const faq = await faqService.getById(id);
      if (!faq) return notFound(res, "FAQ not found");

      return response.success(res, faq, "Success get faq");
    } catch (error) {
      return handleFaqError(res, error, "Failed get faq");
    }
  },

  async create(req: Request, res: Response) {
    try {
      const payload = await faqValidateSchema.validate(req.body ?? {}, {
        abortEarly: false,
      });
      const data = await faqService.create(payload);

      return response.success(res, data, "Success create faq");
    } catch (error) {
      return response.error(res, error, "Failed create faq");
    }
  },

  async update(req: Request, res: Response) {
    try {
      const { id } = await faqParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      const payload = await faqUpdateValidateSchema.validate(req.body ?? {}, {
        abortEarly: false,
      });
      const data = await faqService.update(id, payload);

      return response.success(res, data, "Success update faq");
    } catch (error) {
      return handleFaqError(res, error, "Failed update faq");
    }
  },

  async remove(req: Request, res: Response) {
    try {
      const { id } = await faqParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      const data = await faqService.remove(id);

      return response.success(res, data, "Success delete faq");
    } catch (error) {
      return handleFaqError(res, error, "Failed delete faq");
    }
  },

  async toggleStatus(req: Request, res: Response) {
    try {
      const { id } = await faqParamsSchema.validate(req.params, {
        abortEarly: false,
      });
      const { status } = await faqStatusSchema.validate(req.body ?? {}, {
        abortEarly: false,
      });

      const data = await faqService.toggleStatus(id, status);

      return response.success(res, data, "Success toggle faq status");
    } catch (error) {
      return handleFaqError(res, error, "Failed toggle faq status");
    }
  },
};
