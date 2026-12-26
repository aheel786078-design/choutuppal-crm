import { NextResponse } from 'next/server'
import { loadStore, saveStore } from '@/lib/store'
import { requireAuth } from '@/lib/auth-server'
import { enqueueBackgroundJob } from '@/lib/job-queue'
import { withTelemetry } from '@/lib/telemetry'
import {
  DEFAULT_NEWS_QUERIES,
  getEffectiveEditorialConfig,
  getNextWeeklyTopic,
  persistEditorialToSupabase,
  refreshNewsPhotosInStore,
  restoreEditorialFromSupabase,
  runDailyNewsAutomation,
  runWeeklyBlogAutomation,
} from '@/lib/editorial-automation'
import type { AdminDataStore } from '@/lib/types'

export const dynamic = 'force-dynamic'

function buildSafeConfigResponse(store: AdminDataStore) {
  const cfg = getEffectiveEditorialConfig(store)
  const nextTopic = getNextWeeklyTopic(store)
  const autoNewsCount = (store.news || []).filter((n) => n.automationSource === 'daily_news_auto').length
  const autoBlogCount = (store.news || []).filter((n) => n.automationSource === 'weekly_blog_auto').length

  return {
    dailyNewsAutoEnabled: cfg.dailyNewsAutoEnabled,
    dailyNewsAutoPublish: cfg.dailyNewsAutoPublish,
    dailyNewsSearchQueries: cfg.dailyNewsSearchQueries,
    dailyNewsMaxPerRun: cfg.dailyNewsMaxPerRun,
    dailyNewsLastRunAt: cfg.dailyNewsLastRunAt,
    dailyNewsLastStatus: cfg.dailyNewsLastStatus,
    weeklyBlogAutoEnabled: cfg.weeklyBlogAutoEnabled,
    weeklyBlogAutoPublish: cfg.weeklyBlogAutoPublish,
    weeklyBlogDayOfWeek: cfg.weeklyBlogDayOfWeek,
    weeklyBlogLastRunAt: cfg.weeklyBlogLastRunAt,
    weeklyBlogLastStatus: cfg.weeklyBlogLastStatus,
    hasAiKey: Boolean(cfg.aiKey),
    maskedAiKey: cfg.aiKey ? '••••••••' + cfg.aiKey.slice(-6) : '',
    nextWeeklyTopicTitle: nextTopic.teluguTitle,
    autoNewsCount,
    autoBlogCount,
  }
}

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const store = loadStore()
  await restoreEditorialFromSupabase(store)

  return NextResponse.json({
    success: true,
    config: buildSafeConfigResponse(store),
  })
}

export async function POST(req: Request) {
  return withTelemetry('/api/admin/editorial-automation', req, async () => {
    try {
    const auth = await requireAuth(req)
    if (auth.errorResponse) return auth.errorResponse

    if (auth.user.role !== 'SUPER_ADMIN' && auth.user.role !== 'PLATFORM_OPERATOR') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Only Platform Super Admin can configure automation' },
        { status: 403 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const action = String(body.action || 'save_settings')

    const store = loadStore()
    await restoreEditorialFromSupabase(store)
    if (!store.settings) store.settings = {} as AdminDataStore['settings']

    if (typeof body.dailyNewsAutoEnabled === 'boolean') {
      store.settings.dailyNewsAutoEnabled = body.dailyNewsAutoEnabled
    }
    if (typeof body.dailyNewsAutoPublish === 'boolean') {
      store.settings.dailyNewsAutoPublish = body.dailyNewsAutoPublish
    }
    if (Array.isArray(body.dailyNewsSearchQueries)) {
      const cleaned = body.dailyNewsSearchQueries.map((q: any) => String(q).trim()).filter(Boolean)
      store.settings.dailyNewsSearchQueries = cleaned.length > 0 ? cleaned : DEFAULT_NEWS_QUERIES
    } else if (typeof body.dailyNewsSearchQueries === 'string') {
      const cleaned = body.dailyNewsSearchQueries
        .split(',')
        .map((q: string) => q.trim())
        .filter(Boolean)
      store.settings.dailyNewsSearchQueries = cleaned.length > 0 ? cleaned : DEFAULT_NEWS_QUERIES
    }
    if (body.dailyNewsMaxPerRun !== undefined) {
      store.settings.dailyNewsMaxPerRun = Math.min(Math.max(Number(body.dailyNewsMaxPerRun) || 4, 1), 10)
    }
    if (typeof body.weeklyBlogAutoEnabled === 'boolean') {
      store.settings.weeklyBlogAutoEnabled = body.weeklyBlogAutoEnabled
    }
    if (typeof body.weeklyBlogAutoPublish === 'boolean') {
      store.settings.weeklyBlogAutoPublish = body.weeklyBlogAutoPublish
    }
    if (body.weeklyBlogDayOfWeek !== undefined) {
      const d = Number(body.weeklyBlogDayOfWeek)
      if (!Number.isNaN(d) && d >= 0 && d <= 6) {
        store.settings.weeklyBlogDayOfWeek = d
      }
    }
    if (body.editorialAiApiKey !== undefined) {
      const incomingKey = String(body.editorialAiApiKey).trim()
      if (!incomingKey.startsWith('••••')) {
        store.settings.editorialAiApiKey = incomingKey
      }
    }

    saveStore(store)
    await persistEditorialToSupabase(store)

    // Optional background queue execution (`async: true`) for heavy editorial/AI jobs
    if (body.async === true && (action === 'run_daily_news' || action === 'run_weekly_blog' || action === 'run_both')) {
      const job = await enqueueBackgroundJob({
        type: `editorial:${action}`,
        endpointPath: '/api/cron/editorial',
        payload: { action },
        fallbackTask: async () => {
          if (action === 'run_daily_news' || action === 'run_both') {
            await runDailyNewsAutomation(store, { force: true })
          }
          if (action === 'run_weekly_blog' || action === 'run_both') {
            await runWeeklyBlogAutomation(store, { force: true })
          }
        },
      })
      return NextResponse.json({
        success: true,
        queued: true,
        job,
        message: 'Editorial automation queued in background worker!',
        config: buildSafeConfigResponse(store),
      })
    }

    let newsResult: Awaited<ReturnType<typeof runDailyNewsAutomation>> | null = null
    let blogResult: Awaited<ReturnType<typeof runWeeklyBlogAutomation>> | null = null

    if (action === 'run_daily_news' || action === 'run_both') {
      newsResult = await runDailyNewsAutomation(store, { force: true })
    }
    if (action === 'run_weekly_blog' || action === 'run_both') {
      blogResult = await runWeeklyBlogAutomation(store, { force: true })
    }
    let photoRefreshCount = 0
    if (action === 'refresh_photos') {
      const refreshed = await refreshNewsPhotosInStore(store, { resolveRemoteOg: true, persist: true })
      photoRefreshCount = refreshed.updatedCount
    }

    let message = 'Automation settings saved!'
    if (action === 'run_daily_news' && newsResult) {
      message = newsResult.status
    } else if (action === 'run_weekly_blog' && blogResult) {
      message = blogResult.status
    } else if (action === 'run_both') {
      message = `News: ${newsResult?.addedCount || 0} added | Blog: ${blogResult?.addedCount || 0} added`
    } else if (action === 'refresh_photos') {
      message = `Updated ${photoRefreshCount} news article photo(s) with story-matched images!`
    }

    return NextResponse.json({
      success: true,
      message,
      config: buildSafeConfigResponse(store),
      newsResult,
      blogResult,
    })
    } catch (err: any) {
      console.error('[Admin Editorial Automation Error]:', err)
      return NextResponse.json(
        { success: false, error: err.message || 'Automation request failed' },
        { status: 500 }
      )
    }
  })
}
