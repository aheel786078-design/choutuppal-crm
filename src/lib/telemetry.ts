import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { logger } from './logger'
import { fetchWithTimeout } from './fetch-with-timeout'

interface LatencySample {
  route: string
  durationMs: number
  status: number
  ts: number
}

const MAX_SAMPLES = 500
const latencyRing: LatencySample[] = []

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return Math.round(sorted[idx] * 100) / 100
}

export function recordApiLatency(route: string, durationMs: number, status: number) {
  latencyRing.push({ route, durationMs, status, ts: Date.now() })
  if (latencyRing.length > MAX_SAMPLES) {
    latencyRing.splice(0, latencyRing.length - MAX_SAMPLES)
  }
}

export function getLatencyStats() {
  const now = Date.now()
  const recent = latencyRing.filter((s) => now - s.ts <= 3600_000)
  const allDurations = recent.map((s) => s.durationMs).sort((a, b) => a - b)
  const errorCount = recent.filter((s) => s.status >= 500).length

  const perRouteMap = new Map<string, number[]>()
  for (const sample of recent) {
    const list = perRouteMap.get(sample.route) || []
    list.push(sample.durationMs)
    perRouteMap.set(sample.route, list)
  }

  const routes = Array.from(perRouteMap.entries()).map(([route, durations]) => {
    const sorted = [...durations].sort((a, b) => a - b)
    const sum = sorted.reduce((a, b) => a + b, 0)
    return {
      route,
      count: sorted.length,
      avgMs: Math.round((sum / sorted.length) * 100) / 100,
      p50Ms: percentile(sorted, 50),
      p95Ms: percentile(sorted, 95),
      p99Ms: percentile(sorted, 99),
    }
  })

  routes.sort((a, b) => b.p95Ms - a.p95Ms)

  return {
    sampleCount: allDurations.length,
    p50Ms: percentile(allDurations, 50),
    p95Ms: percentile(allDurations, 95),
    p99Ms: percentile(allDurations, 99),
    errorRatePercent: recent.length > 0 ? Math.round((errorCount / recent.length) * 10000) / 100 : 0,
    routes: routes.slice(0, 15),
    otelConfigured: Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT),
  }
}

export function parseTraceparent(header?: string | null): { traceId: string; parentSpanId?: string } {
  if (header) {
    const parts = header.trim().split('-')
    if (parts.length === 4 && /^[a-f0-9]{32}$/i.test(parts[1]) && /^[a-f0-9]{16}$/i.test(parts[2])) {
      return { traceId: parts[1].toLowerCase(), parentSpanId: parts[2].toLowerCase() }
    }
  }
  return { traceId: crypto.randomBytes(16).toString('hex') }
}

async function emitOtlpSpan(params: {
  traceId: string
  spanId: string
  parentSpanId?: string
  name: string
  startUnixNano: bigint
  endUnixNano: bigint
  status: number
  attributes?: Record<string, string | number>
}) {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.replace(/\/$/, '')
  if (!endpoint) return

  const url = endpoint.endsWith('/v1/traces') ? endpoint : `${endpoint}/v1/traces`
  const attrs = Object.entries(params.attributes || {}).map(([key, val]) => ({
    key,
    value: typeof val === 'number' ? { intValue: String(Math.round(val)) } : { stringValue: String(val) },
  }))

  const body = {
    resourceSpans: [
      {
        resource: {
          attributes: [{ key: 'service.name', value: { stringValue: 'choutuppal-platform' } }],
        },
        scopeSpans: [
          {
            scope: { name: 'choutuppal.telemetry', version: '1.0.0' },
            spans: [
              {
                traceId: params.traceId,
                spanId: params.spanId,
                parentSpanId: params.parentSpanId || '',
                name: params.name,
                kind: 2, // SERVER
                startTimeUnixNano: params.startUnixNano.toString(),
                endTimeUnixNano: params.endUnixNano.toString(),
                attributes: [
                  { key: 'http.status_code', value: { intValue: String(params.status) } },
                  ...attrs,
                ],
                status: { code: params.status >= 500 ? 2 : 1 },
              },
            ],
          },
        ],
      },
    ],
  }

  await fetchWithTimeout(
    url,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.OTEL_EXPORTER_OTLP_HEADERS ? { Authorization: process.env.OTEL_EXPORTER_OTLP_HEADERS } : {}),
      },
      body: JSON.stringify(body),
    },
    1500
  ).catch(() => {})
}

export async function withTelemetry(
  route: string,
  req: Request,
  handler: (ctx: { traceId: string; spanId: string }) => Promise<NextResponse | Response>
): Promise<NextResponse | Response> {
  const { traceId, parentSpanId } = parseTraceparent(req.headers.get('traceparent'))
  const spanId = crypto.randomBytes(8).toString('hex')
  const startMs = performance.now()
  const startUnixNano = BigInt(Date.now()) * BigInt(1_000_000)

  let response: NextResponse | Response
  try {
    response = await handler({ traceId, spanId })
  } catch (err: any) {
    const durationMs = Math.round((performance.now() - startMs) * 100) / 100
    recordApiLatency(route, durationMs, 500)
    logger.error('api.unhandled_exception', {
      traceId,
      route,
      durationMs,
      status: 500,
      error: err?.message || 'Unknown error',
    })
    throw err
  }

  const durationMs = Math.round((performance.now() - startMs) * 100) / 100
  const endUnixNano = BigInt(Date.now()) * BigInt(1_000_000)
  const status = response.status || 200

  recordApiLatency(route, durationMs, status)
  logger.info('api.request', {
    traceId,
    route,
    method: req.method,
    status,
    durationMs,
  })

  try {
    response.headers.set('x-trace-id', traceId)
    response.headers.set('traceparent', `00-${traceId}-${spanId}-01`)
    response.headers.set('x-response-time-ms', String(durationMs))
  } catch {
    // Immutable headers fallback
  }

  // Fire-and-forget OTLP export if OTEL_EXPORTER_OTLP_ENDPOINT is configured
  void emitOtlpSpan({
    traceId,
    spanId,
    parentSpanId,
    name: `${req.method} ${route}`,
    startUnixNano,
    endUnixNano,
    status,
    attributes: { 'http.route': route, 'http.method': req.method },
  })

  return response
}
