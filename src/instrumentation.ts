import { logger } from './lib/logger'

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    logger.info('telemetry.instrumentation_registered', {
      otelConfigured: Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT),
      redisConfigured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
      nodeVersion: process.version,
    })
  }
}
