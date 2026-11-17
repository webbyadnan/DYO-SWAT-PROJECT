import type { ZodType } from 'zod'
import { paginationQuerySchema, type PaginationQuery } from '../../shared/domain.js'

export function parseBody<T>(schema: ZodType<T>, body: unknown): T {
  return schema.parse(body)
}

export function parsePagination(query: unknown): PaginationQuery {
  return paginationQuerySchema.parse(query)
}
