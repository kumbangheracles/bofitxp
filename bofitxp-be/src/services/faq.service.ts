import { Prisma } from "../generated/prisma/client";
import {
  Faq_tableCreateInput,
  Faq_tableUpdateInput,
} from "../generated/prisma/models";
import prisma from "../utils/prisma";
import { Pagination } from "../utils/response";

type GetAllQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: boolean;
};

export class faqService {
  async getAll(query: GetAllQuery = {}) {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
    const search = query.search?.trim();

    const where: Prisma.Faq_tableWhereInput = {
      ...(typeof query.status === "boolean" ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { question: { contains: search, mode: "insensitive" } },
              { answer: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [results, total] = await prisma.$transaction([
      prisma.faq_table.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.faq_table.count({ where }),
    ]);

    const pagination: Pagination = {
      current: page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };

    return { results, pagination };
  }

  async getById(id: string) {
    return prisma.faq_table.findUnique({ where: { id } });
  }

  async create(payload: Faq_tableCreateInput) {
    const existing = await prisma.faq_table.findUnique({
      where: { question: payload.question },
    });
    if (existing) {
      throw new Error("question is already in use");
    }

    const faq = await prisma.faq_table.create({ data: payload });
    return { faq };
  }

  async update(id: string, payload: Faq_tableUpdateInput) {
    const current = await prisma.faq_table.findUnique({ where: { id } });
    if (!current) {
      throw new Error("FAQ not found");
    }

    if (typeof payload.question === "string") {
      const existing = await prisma.faq_table.findUnique({
        where: { question: payload.question },
      });
      if (existing && existing.id !== id) {
        throw new Error("question is already in use");
      }
    }

    const faq = await prisma.faq_table.update({ where: { id }, data: payload });
    return { faq };
  }

  async remove(id: string) {
    const current = await prisma.faq_table.findUnique({ where: { id } });
    if (!current) {
      throw new Error("FAQ not found");
    }

    const faq = await prisma.faq_table.delete({ where: { id } });
    return { faq };
  }

  async toggleStatus(id: string, status: boolean) {
    const current = await prisma.faq_table.findUnique({ where: { id } });
    if (!current) {
      throw new Error("FAQ not found");
    }

    const faq = await prisma.faq_table.update({
      where: { id },
      data: { status },
    });
    return { faq };
  }
}

export default new faqService();
