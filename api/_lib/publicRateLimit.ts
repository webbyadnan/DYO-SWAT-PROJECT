import { createHash } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { HttpError } from './errors.js'
import { readRateLimitEnvironment } from './serverEnv.js'
import { getSupabaseServerClient } from './supabaseServer.js'

export interface PublicRateLimiter {
  check(request: Request): Promise<{ allowed: boolean; retryAfterSeconds: number }>
}

const limits: Record<string, { requests: number; windowSeconds: number }> = {
  '/application-uploads': { requests: 5, windowSeconds: 900 },
  '/applications': { requests: 5, windowSeconds: 900 },
  '/youth-registrations': { requests: 5, windowSeconds: 900 },
  '/volunteers': { requests: 10, windowSeconds: 900 },
  '/appointments': { requests: 10, windowSeconds: 900 },
  '/contact': { requests: 10, windowSeconds: 900 },
  '/application-status': { requests: 30, windowSeconds: 900 },
  '/domicile-upload-auth': { requests: 5, windowSeconds: 900 },
  '/apply': { requests: 5, windowSeconds: 900 },
  '/status-check': { requests: 20, windowSeconds: 900 },
  '/login': { requests: 5, windowSeconds: 900 },
}

function clientAddress(request: Request): string {
  const forwarded = request.headers['x-forwarded-for']
  const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]
  return firstForwarded?.trim() || request.headers['x-real-ip']?.toString().trim() || request.ip || 'unknown'
}

export const supabasePublicRateLimiter: PublicRateLimiter = {
  async check(request) {
    const limit = limits[request.path] ?? { requests: 10, windowSeconds: 900 }
    const secret = readRateLimitEnvironment().PUBLIC_RATE_LIMIT_SECRET
    const keyHash = createHash('sha256').update(`${secret}:${clientAddress(request)}`).digest('hex')
    const { data, error } = await getSupabaseServerClient().rpc('consume_public_rate_limit', {
      p_scope: request.path,
      p_key_hash: keyHash,
      p_window_seconds: limit.windowSeconds,
      p_request_limit: limit.requests,
    })
    if (error || !data?.[0]) throw new HttpError(503, 'rate_limit_unavailable', 'The service is temporarily unavailable. Please try again later.')
    return { allowed: data[0].allowed, retryAfterSeconds: data[0].retry_after_seconds }
  },
}

export const allowAllPublicRateLimiter: PublicRateLimiter = {
  async check() { return { allowed: true, retryAfterSeconds: 0 } },
}

export function createPublicRateLimitHandler(rateLimiter: PublicRateLimiter) {
  return async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await rateLimiter.check(request)
      if (!result.allowed) {
        response.setHeader('retry-after', String(result.retryAfterSeconds))
        throw new HttpError(429, 'rate_limited', 'Too many requests. Please wait before trying again.')
      }
      next()
    } catch (error) {
      next(error)
    }
  }
}
