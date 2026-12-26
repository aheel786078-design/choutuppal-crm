export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export interface CircuitBreakerOptions {
  failureThreshold?: number
  cooldownMs?: number
}

export class CircuitOpenError extends Error {
  readonly service: string
  constructor(service: string) {
    super(`Service "${service}" is temporarily unavailable (circuit breaker open).`)
    this.name = 'CircuitOpenError'
    this.service = service
  }
}

export class CircuitBreaker {
  readonly name: string
  private readonly failureThreshold: number
  private readonly cooldownMs: number
  private state: CircuitState = 'CLOSED'
  private failures = 0
  private lastFailureAt = 0
  private totalTrips = 0

  constructor(name: string, opts: CircuitBreakerOptions = {}) {
    this.name = name
    this.failureThreshold = opts.failureThreshold ?? 4
    this.cooldownMs = opts.cooldownMs ?? 30_000
  }

  getSnapshot() {
    if (this.state === 'OPEN' && Date.now() - this.lastFailureAt >= this.cooldownMs) {
      this.state = 'HALF_OPEN'
    }
    return {
      name: this.name,
      state: this.state,
      failures: this.failures,
      totalTrips: this.totalTrips,
      lastFailureAt: this.lastFailureAt ? new Date(this.lastFailureAt).toISOString() : null,
    }
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const snap = this.getSnapshot()
    if (snap.state === 'OPEN') {
      throw new CircuitOpenError(this.name)
    }

    try {
      const result = await fn()
      this.failures = 0
      this.state = 'CLOSED'
      return result
    } catch (err) {
      this.failures += 1
      this.lastFailureAt = Date.now()
      if (this.failures >= this.failureThreshold || this.state === 'HALF_OPEN') {
        if (this.state !== 'OPEN') this.totalTrips += 1
        this.state = 'OPEN'
      }
      throw err
    }
  }
}

const registry = new Map<string, CircuitBreaker>()

export function getCircuitBreaker(name: string, opts?: CircuitBreakerOptions): CircuitBreaker {
  let breaker = registry.get(name)
  if (!breaker) {
    breaker = new CircuitBreaker(name, opts)
    registry.set(name, breaker)
  }
  return breaker
}

export function getAllCircuitBreakerStates() {
  return Array.from(registry.values()).map((b) => b.getSnapshot())
}
