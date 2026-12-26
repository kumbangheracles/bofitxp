import instance from "@/utils/axios/instance";

export type Faq = {
  id: string;
  question: string;
  answer: string;
  status: boolean;
  createdAt: string;
  updatedAt: string;
};

export class FaqService {
  async getActiveFaqs(limit = 7): Promise<Faq[]> {
    const result = await instance.get("/faq", {
      params: {
        status: true,
        limit,
      },
    });
    const results = (result.data?.results ?? []) as Faq[];
    return results.slice(0, limit);
  }
}

export default new FaqService();
