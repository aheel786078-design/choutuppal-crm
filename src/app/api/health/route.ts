import { NextResponse } from 'next/server'
import { withTelemetry, getLatencyStats } from '@/lib/telemetry'
import { getCacheStats } from '@/lib/redis-cache'
import { getAllCircuitBreakerStates } from '@/lib/circuit-breaker'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  return withTelemetry('/api/health', req, async ({ traceId }) => {
    const latency = getLatencyStats()
    const cache = getCacheStats()
    const circuitBreakers = getAllCircuitBreakerStates()

    return NextResponse.json(
      {
        status: 'ok',
        service: 'choutuppal-platform',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        traceId,
        cache,
        latency: {
          sampleCount: latency.sampleCount,
          p50Ms: latency.p50Ms,
          p95Ms: latency.p95Ms,
          p99Ms: latency.p99Ms,
          errorRatePercent: latency.errorRatePercent,
        },
        circuitBreakers,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    )
  })
}
