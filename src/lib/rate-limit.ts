import { NextResponse } from 'next/server'
import { redisIncrWithExpiry } from './redis-cache'

interface WindowCounter {
  count: number
  resetAt: number
}

const localRateStore = new Map<string, WindowCounter>()

export interface RateLimitResult {
  allowed: boolean
  limit: number
  remaining: number
  resetAt: number
  backend: 'redis' | 'memory'
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('x-real-ip')?.trim() || '127.0.0.1'
}

export async function rateLimit(
  bucketKey: string,
  limit = 60,
  windowSeconds = 60
): Promise<RateLimitResult> {
  const safeKey = `rl:${bucketKey.replace(/[^a-zA-Z0-9:_-]/g, '_')}`
  const remote = await redisIncrWithExpiry(safeKey, windowSeconds)
  const now = Date.now()
  const resetAt = now + windowSeconds * 1000

  if (remote) {
    return {
      allowed: remote.count <= limit,
      limit,
      remaining: Math.max(0, limit - remote.count),
      resetAt,
      backend: 'redis',
    }
  }

  // Bounded memory fallback when Upstash Redis is not configured
  if (localRateStore.size > 1000) {
    for (const [k, v] of localRateStore.entries()) {
      if (v.resetAt <= now) localRateStore.delete(k)
    }
  }

  const existing = localRateStore.get(safeKey)
  if (!existing || existing.resetAt <= now) {
    localRateStore.set(safeKey, { count: 1, resetAt })
    return { allowed: true, limit, remaining: Math.max(0, limit - 1), resetAt, backend: 'memory' }
  }

  existing.count += 1
  return {
    allowed: existing.count <= limit,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    backend: 'memory',
  }
}

export function rateLimitExceededResponse(result: RateLimitResult, message?: string) {
  const retryAfterSec = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))
  return NextResponse.json(
    {
      success: false,
      error: message || 'Too many requests. Please slow down and try again shortly.',
      retryAfterSeconds: retryAfterSec,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSec),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.floor(result.resetAt / 1000)),
      },
    }
  )
}
