import { fetchWithTimeout } from './fetch-with-timeout'

interface MemoryEntry {
  value: string
  expiresAt: number
}

const memoryCache = new Map<string, MemoryEntry>()
const MAX_MEMORY_ENTRIES = 500

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, '')
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? { url, token } : null
}

export function isRedisConfigured(): boolean {
  return Boolean(getUpstashConfig())
}

function pruneMemoryCache() {
  const now = Date.now()
  for (const [k, entry] of memoryCache.entries()) {
    if (entry.expiresAt <= now) memoryCache.delete(k)
  }
  while (memoryCache.size > MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value
    if (!oldestKey) break
    memoryCache.delete(oldestKey)
  }
}

async function runUpstashCommand<T = unknown>(command: (string | number)[]): Promise<T | null> {
  const cfg = getUpstashConfig()
  if (!cfg) return null
  try {
    const res = await fetchWithTimeout(
      cfg.url,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(command),
        cache: 'no-store',
      },
      2500
    )
    if (!res.ok) return null
    const data = await res.json()
    return (data?.result ?? null) as T | null
  } catch {
    return null
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const remote = await runUpstashCommand<string | null>(['GET', key])
  if (typeof remote === 'string') {
    try {
      return JSON.parse(remote) as T
    } catch {
      return remote as unknown as T
    }
  }

  const local = memoryCache.get(key)
  if (!local) return null
  if (local.expiresAt <= Date.now()) {
    memoryCache.delete(key)
    return null
  }
  try {
    return JSON.parse(local.value) as T
  } catch {
    return null
  }
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds = 60): Promise<void> {
  const serialized = JSON.stringify(value)
  pruneMemoryCache()
  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  })
  await runUpstashCommand(['SET', key, serialized, 'EX', Math.max(1, Math.floor(ttlSeconds))])
}

export async function cacheDel(keyOrPrefix: string): Promise<void> {
  for (const key of memoryCache.keys()) {
    if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) {
      memoryCache.delete(key)
    }
  }
  if (!keyOrPrefix.endsWith('*')) {
    await runUpstashCommand(['DEL', keyOrPrefix])
  }
}

export async function withRedisCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>
): Promise<{ data: T; cached: boolean; backend: 'redis' | 'memory' | 'origin' }> {
  const remoteHit = await runUpstashCommand<string | null>(['GET', key])
  if (typeof remoteHit === 'string') {
    try {
      return { data: JSON.parse(remoteHit) as T, cached: true, backend: 'redis' }
    } catch {
      // Fall through if malformed
    }
  }

  const localHit = memoryCache.get(key)
  if (localHit && localHit.expiresAt > Date.now()) {
    try {
      return { data: JSON.parse(localHit.value) as T, cached: true, backend: 'memory' }
    } catch {
      // Fall through
    }
  }

  const fresh = await loader()
  await cacheSet(key, fresh, ttlSeconds)
  return { data: fresh, cached: false, backend: 'origin' }
}

/**
 * Atomic fixed-window counter via Redis INCR + EXPIRE for distributed rate limiting.
 */
export async function redisIncrWithExpiry(
  key: string,
  windowSeconds: number
): Promise<{ count: number; backend: 'redis' | 'memory' } | null> {
  const count = await runUpstashCommand<number>(['INCR', key])
  if (typeof count === 'number') {
    if (count === 1) {
      await runUpstashCommand(['EXPIRE', key, Math.max(1, Math.floor(windowSeconds))])
    }
    return { count, backend: 'redis' }
  }
  return null
}

export function getCacheStats() {
  pruneMemoryCache()
  return {
    redisConfigured: isRedisConfigured(),
    memoryEntries: memoryCache.size,
  }
}
