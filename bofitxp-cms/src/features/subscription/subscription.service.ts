import { api, unwrap } from "@/libs/axios";
import { toPaginationMeta } from "@/types/http.type";
import {
  CreateSubscriptionInput,
  Subscription,
  SubscriptionQueryParams,
  UpdateSubscriptionPayload,
} from "@/types/subscription.type";

export class SubscriptionService {
  async getAll(params: SubscriptionQueryParams = {}) {
    const res = await api.get("/subs", {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 10,
        ...(params.search ? { search: params.search } : {}),
        ...(params.source ? { source: params.source } : {}),
        ...(params.status ? { status: params.status } : {}),
      },
    });

    return {
      data: res.data.results as Subscription[],
      pagination: toPaginationMeta(res.data.pagination),
    };
  }

  async getById(id: string) {
    const res = await api.get(`/subs/${id}`);
    return unwrap<Subscription>(res);
  }

  async createSubscription(payload: CreateSubscriptionInput) {
    const res = await api.post("/subs", payload);
    return unwrap<{ subscription: Subscription }>(res);
  }

  async updateSubscription(id: string, payload: UpdateSubscriptionPayload) {
    const res = await api.patch(`/subs/${id}`, payload);
    return unwrap<{ subscription: Subscription }>(res);
  }

  async deleteSubscription(id: string) {
    const res = await api.delete(`/subs/${id}`);
    return unwrap<{ subscription: Subscription }>(res);
  }
}

export const subscriptionService = new SubscriptionService();
