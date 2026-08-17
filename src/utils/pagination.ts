export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(query: Record<string, unknown>, maxLimit = 100): ParsedPagination {
  let page = parseInt(String(query.page ?? '1'), 10);
  let limit = parseInt(String(query.limit ?? '20'), 10);

  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(limit) || limit < 1) limit = 20;
  if (limit > maxLimit) limit = maxLimit;

  return { page, limit, skip: (page - 1) * limit };
}

export function parseSort(
  sortParam: unknown,
  allowedFields: string[],
  defaultField = 'createdAt',
): { field: string; direction: 'asc' | 'desc' } {
  if (typeof sortParam !== 'string' || !sortParam) {
    return { field: defaultField, direction: 'desc' };
  }
  const direction = sortParam.startsWith('-') ? 'desc' : 'asc';
  const field = sortParam.replace(/^-/, '');
  if (!allowedFields.includes(field)) {
    return { field: defaultField, direction: 'desc' };
  }
  return { field, direction };
}
