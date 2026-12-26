import { cacheGet, cacheSet } from './redis-cache'

interface IdempotencyEnvelope<T> {
  completedAt: string
  result: T
}

export async function runIdempotent<T>(
  scope: string,
  idempotencyKey: string | null | undefined,
  ttlSeconds: number,
  fn: () => Promise<T>
): Promise<{ deduplicated: boolean; data: T }> {
  const cleanKey = idempotencyKey?.trim()
  if (!cleanKey) {
    const fresh = await fn()
    return { deduplicated: false, data: fresh }
  }

  const storageKey = `idem:${scope}:${cleanKey.replace(/[^a-zA-Z0-9_.:-]/g, '_')}`
  const cached = await cacheGet<IdempotencyEnvelope<T>>(storageKey)
  if (cached && cached.result !== undefined) {
    return { deduplicated: true, data: cached.result }
  }

  const result = await fn()
  await cacheSet<IdempotencyEnvelope<T>>(
    storageKey,
    { completedAt: new Date().toISOString(), result },
    ttlSeconds
  )
  return { deduplicated: false, data: result }
}
