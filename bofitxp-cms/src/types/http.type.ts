export interface ApiPagination {
  current: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const toPaginationMeta = (p: ApiPagination): PaginationMeta => ({
  current_page: p.current,
  last_page: Math.max(p.totalPages, 1),
  per_page: p.limit,
  total: p.total,
  from: p.total === 0 ? 0 : (p.current - 1) * p.limit + 1,
  to: Math.min(p.current * p.limit, p.total),
});

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}
