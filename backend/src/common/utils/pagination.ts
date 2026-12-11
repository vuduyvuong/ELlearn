export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(
  rawPage?: string | number,
  rawLimit?: string | number,
  maxLimit = 100,
  defaultLimit = 24,
): ParsedPagination {
  const p = Number(rawPage);
  const l = Number(rawLimit);
  const page = Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  const limit =
    Number.isFinite(l) && l >= 1
      ? Math.min(maxLimit, Math.floor(l))
      : defaultLimit;
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function buildPaginationMeta(
  page: number,
  limit: number,
  total: number,
) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
