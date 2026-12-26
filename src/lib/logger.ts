export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogContext {
  traceId?: string
  requestId?: string
  route?: string
  userId?: string
  durationMs?: number
  status?: number
  [key: string]: unknown
}

function writeLog(level: LogLevel, msg: string, context?: LogContext) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'choutuppal-platform',
    env: process.env.NODE_ENV || 'development',
    msg,
    ...context,
  }
  const serialized = JSON.stringify(entry)
  if (level === 'error') {
    console.error(serialized)
  } else if (level === 'warn') {
    console.warn(serialized)
  } else {
    console.log(serialized)
  }
}

export const logger = {
  debug: (msg: string, context?: LogContext) => {
    if (process.env.NODE_ENV !== 'production' || process.env.LOG_LEVEL === 'debug') {
      writeLog('debug', msg, context)
    }
  },
  info: (msg: string, context?: LogContext) => writeLog('info', msg, context),
  warn: (msg: string, context?: LogContext) => writeLog('warn', msg, context),
  error: (msg: string, context?: LogContext) => writeLog('error', msg, context),
}

export function createRequestLogger(req: Request, route: string, traceId?: string) {
  const requestId = req.headers.get('x-request-id') || cryptoRandomId(8)
  const resolvedTrace = traceId || cryptoRandomId(16)
  return {
    requestId,
    traceId: resolvedTrace,
    info: (msg: string, extra?: LogContext) =>
      logger.info(msg, { requestId, traceId: resolvedTrace, route, ...extra }),
    warn: (msg: string, extra?: LogContext) =>
      logger.warn(msg, { requestId, traceId: resolvedTrace, route, ...extra }),
    error: (msg: string, extra?: LogContext) =>
      logger.error(msg, { requestId, traceId: resolvedTrace, route, ...extra }),
  }
}

function cryptoRandomId(byteLen: number): string {
  const arr = new Uint8Array(byteLen)
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(arr)
  } else {
    for (let i = 0; i < byteLen; i++) arr[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}
