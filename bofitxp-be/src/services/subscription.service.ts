import { Prisma } from "../generated/prisma/client";
import { SubscriptionSource } from "../generated/prisma/enums";
import prisma from "../utils/prisma";
import { Pagination } from "../utils/response";

export type SubscriptionStatusFilter = "active" | "expired";

export type GetAllSubscriptionQuery = {
  page?: number;
  limit?: number;
  search?: string;
  source?: SubscriptionSource;
  status?: SubscriptionStatusFilter;
};

export type SubscriptionCreatePayload = {
  userId: string;
  source?: SubscriptionSource;
  startsAt?: Date;
  expiresAt: Date;
};

export type SubscriptionUpdatePayload = {
  userId?: string;
  source?: SubscriptionSource;
  startsAt?: Date;
  expiresAt?: Date;
};

const userSelect = {
  id: true,
  fullName: true,
  username: true,
  email: true,
  avatarUrl: true,
} satisfies Prisma.UsersSelect;

export class SubscriptionService {
  async getAll(query: GetAllSubscriptionQuery = {}) {
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
    const search = query.search?.trim();
    const now = new Date();

    const where: Prisma.SubscriptionWhereInput = {
      ...(query.source ? { source: query.source } : {}),
      ...(query.status === "active"
        ? { startsAt: { lte: now }, expiresAt: { gt: now } }
        : query.status === "expired"
          ? { expiresAt: { lte: now } }
          : {}),
      ...(search
        ? {
            OR: [
              { user: { fullName: { contains: search, mode: "insensitive" } } },
              { user: { username: { contains: search, mode: "insensitive" } } },
              { user: { email: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [results, total] = await prisma.$transaction([
      prisma.subscription.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ expiresAt: "desc" }, { startsAt: "desc" }],
        include: { user: { select: userSelect } },
      }),
      prisma.subscription.count({ where }),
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
    return prisma.subscription.findUnique({
      where: { id },
      include: { user: { select: userSelect } },
    });
  }

  async create(payload: SubscriptionCreatePayload) {
    const user = await prisma.users.findUnique({
      where: { id: payload.userId },
      select: { id: true },
    });
    if (!user) throw new Error("User not found");

    const startsAt = payload.startsAt ?? new Date();
    const expiresAt = payload.expiresAt;

    if (expiresAt.getTime() <= startsAt.getTime()) {
      throw new Error("expiresAt must be after startsAt");
    }

    const subscription = await prisma.subscription.create({
      data: {
        userId: payload.userId,
        source: payload.source ?? SubscriptionSource.ADMIN_GRANT,
        startsAt,
        expiresAt,
      },
      include: { user: { select: userSelect } },
    });

    return { subscription };
  }

  async update(id: string, payload: SubscriptionUpdatePayload) {
    const current = await prisma.subscription.findUnique({ where: { id } });
    if (!current) throw new Error("Subscription not found");

    if (payload.userId && payload.userId !== current.userId) {
      const user = await prisma.users.findUnique({
        where: { id: payload.userId },
        select: { id: true },
      });
      if (!user) throw new Error("User not found");
    }

    const startsAt = payload.startsAt ?? current.startsAt;
    const expiresAt = payload.expiresAt ?? current.expiresAt;

    if (expiresAt.getTime() <= startsAt.getTime()) {
      throw new Error("expiresAt must be after startsAt");
    }

    const data: Prisma.SubscriptionUpdateInput = {};
    if (payload.userId !== undefined) data.user = { connect: { id: payload.userId } };
    if (payload.source !== undefined) data.source = payload.source;
    if (payload.startsAt !== undefined) data.startsAt = payload.startsAt;
    if (payload.expiresAt !== undefined) data.expiresAt = payload.expiresAt;

    const subscription = await prisma.subscription.update({
      where: { id },
      data,
      include: { user: { select: userSelect } },
    });

    return { subscription };
  }

  async remove(id: string) {
    const current = await prisma.subscription.findUnique({ where: { id } });
    if (!current) throw new Error("Subscription not found");

    const subscription = await prisma.subscription.delete({
      where: { id },
      include: { user: { select: userSelect } },
    });

    return { subscription };
  }
}

export default new SubscriptionService();
