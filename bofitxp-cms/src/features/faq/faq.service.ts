import { api, unwrap } from "@/libs/axios";
import { toPaginationMeta } from "@/types/http.type";
import {
  CreateFaqInput,
  Faq,
  FaqQueryParams,
  UpdateFaqPayload,
} from "@/types/faq.type";

export class FaqService {
  async getAll(params: FaqQueryParams = {}) {
    const res = await api.get("/faq", {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        ...(params.search ? { search: params.search } : {}),
        ...(typeof params.status === "boolean"
          ? { status: String(params.status) }
          : {}),
      },
    });

    return {
      data: res.data.results as Faq[],
      pagination: toPaginationMeta(res.data.pagination),
    };
  }

  async getById(id: string) {
    const res = await api.get(`/faq/${id}`);
    return unwrap<Faq>(res);
  }

  async createFaq(payload: CreateFaqInput) {
    const res = await api.post("/faq", payload);
    return unwrap<{ faq: Faq }>(res);
  }

  async updateFaq(id: string, payload: UpdateFaqPayload) {
    const res = await api.patch(`/faq/${id}`, payload);
    return unwrap<{ faq: Faq }>(res);
  }

  async deleteFaq(id: string) {
    const res = await api.delete(`/faq/${id}`);
    return unwrap<{ faq: Faq }>(res);
  }

  async toggleStatus(id: string, status: boolean) {
    const res = await api.patch(`/faq/${id}/status`, { status });
    return unwrap<{ faq: Faq }>(res);
  }
}

export const faqService = new FaqService();
