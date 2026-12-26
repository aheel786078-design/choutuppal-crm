import crypto from 'crypto'
import { logger } from './logger'
import { fetchWithTimeout } from './fetch-with-timeout'

export type JobStatus = 'queued' | 'dispatched_qstash' | 'running' | 'completed' | 'failed'

export interface BackgroundJobRecord {
  id: string
  type: string
  status: JobStatus
  attempts: number
  createdAt: string
  finishedAt?: string
  error?: string
}

const jobHistory: BackgroundJobRecord[] = []

function recordJob(job: BackgroundJobRecord) {
  jobHistory.unshift(job)
  if (jobHistory.length > 50) jobHistory.length = 50
}

export function getRecentJobs() {
  return [...jobHistory]
}

export async function enqueueBackgroundJob(options: {
  type: string
  endpointPath?: string
  payload?: Record<string, unknown>
  fallbackTask?: () => Promise<unknown>
}): Promise<BackgroundJobRecord> {
  const jobId = `job_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
  const record: BackgroundJobRecord = {
    id: jobId,
    type: options.type,
    status: 'queued',
    attempts: 0,
    createdAt: new Date().toISOString(),
  }
  recordJob(record)

  const qstashToken = process.env.QSTASH_TOKEN
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '')

  // 1. Prefer distributed Upstash QStash when configured
  if (qstashToken && appUrl && options.endpointPath) {
    try {
      const targetUrl = `${appUrl}${options.endpointPath}`
      const res = await fetchWithTimeout(
        `https://qstash.upstash.io/v2/publish/${encodeURIComponent(targetUrl)}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${qstashToken}`,
            'Content-Type': 'application/json',
            'Upstash-Retries': '3',
            ...(process.env.CRON_SECRET
              ? { 'Upstash-Forward-Authorization': `Bearer ${process.env.CRON_SECRET}` }
              : {}),
          },
          body: JSON.stringify(options.payload || {}),
        },
        4000
      )
      if (res.ok) {
        record.status = 'dispatched_qstash'
        record.attempts = 1
        logger.info('job.dispatched_qstash', { jobId, type: options.type })
        return record
      }
    } catch (err: any) {
      logger.warn('job.qstash_fallback', { jobId, type: options.type, error: err?.message })
    }
  }

  // 2. Non-blocking async background runner with single automatic retry
  if (options.fallbackTask) {
    void (async () => {
      record.status = 'running'
      for (let attempt = 1; attempt <= 2; attempt++) {
        record.attempts = attempt
        try {
          await options.fallbackTask!()
          record.status = 'completed'
          record.finishedAt = new Date().toISOString()
          logger.info('job.completed', { jobId, type: options.type, attempts: attempt })
          return
        } catch (err: any) {
          record.error = err?.message || 'Job failed'
          if (attempt === 2) {
            record.status = 'failed'
            record.finishedAt = new Date().toISOString()
            logger.error('job.failed', { jobId, type: options.type, error: record.error })
          }
        }
      }
    })()
  }

  return record
}
