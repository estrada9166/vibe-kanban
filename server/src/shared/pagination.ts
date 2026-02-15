export interface PaginationParams {
  offset: number;
  limit: number;
  page: number;
  perPage: number;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export function parsePagination(query: { page?: string | number; per_page?: string | number }): PaginationParams {
  const page = Math.max(1, parseInt(String(query.page || "1"), 10) || 1);
  const perPage = Math.min(200, Math.max(1, parseInt(String(query.per_page || "50"), 10) || 50));
  const offset = (page - 1) * perPage;

  return { offset, limit: perPage, page, perPage };
}

export function buildPaginationMeta(total: number, page: number, perPage: number): PaginationMeta {
  return {
    page,
    per_page: perPage,
    total,
    total_pages: Math.ceil(total / perPage),
  };
}

/** Escape special ILIKE/LIKE characters (%, _, \) in user input. */
export function escapeLike(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
