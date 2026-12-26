export interface Faq {
  id: string;
  question: string;
  answer: string;
  status: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FaqQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: boolean;
}

export interface CreateFaqInput {
  question: string;
  answer: string;
  status?: boolean;
}

export interface UpdateFaqPayload {
  question?: string;
  answer?: string;
  status?: boolean;
}
