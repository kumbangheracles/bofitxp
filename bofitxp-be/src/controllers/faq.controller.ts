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
      if (!faq) return response.error(res, new Error("FAQ not found"), "FAQ not found");

      return response.success(res, faq, "Success get faq");
    } catch (error) {
      return response.error(res, error, "Failed get faq");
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
      return response.error(res, error, "Failed update faq");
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
      return response.error(res, error, "Failed delete faq");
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
      const faq = await faqService.getById(id);
      if (!faq) return response.error(res, new Error("FAQ not found"), "FAQ not found");

      const data = await faqService.toggleStatus(id, status);

      return response.success(res, data, "Success toggle faq status");
    } catch (error) {
      return response.error(res, error, "Failed toggle faq status");
    }
  }
};
