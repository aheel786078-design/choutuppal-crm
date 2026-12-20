import { NextResponse } from 'next/server'
import { loadStore, saveStore } from '@/lib/store'
import {
  getEffectiveEditorialConfig,
  restoreEditorialFromSupabase,
  runDailyNewsAutomation,
  runWeeklyBlogAutomation,
} from '@/lib/editorial-automation'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET
    const authHeader = req.headers.get('authorization') || ''
    const isVercelCron = req.headers.get('x-vercel-cron') === '1'
    if (cronSecret && !isVercelCron && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const task = searchParams.get('task') || 'all'
    const force = searchParams.get('force') === '1' || searchParams.get('force') === 'true'

    const store = loadStore()
    await restoreEditorialFromSupabase(store)
    const cfg = getEffectiveEditorialConfig(store)

    let newsResult: Awaited<ReturnType<typeof runDailyNewsAutomation>> | null = null
    let blogResult: Awaited<ReturnType<typeof runWeeklyBlogAutomation>> | null = null

    if (task === 'all' || task === 'daily_news') {
      newsResult = await runDailyNewsAutomation(store, { force })
    }

    if (task === 'all' || task === 'weekly_blog') {
      // On scheduled daily cron runs, check weekly interval (and match configured weekday if never run yet)
      const nowDay = new Date().getDay()
      const neverRanBlog = !cfg.weeklyBlogLastRunAt
      const shouldAttemptWeekly =
        force ||
        task === 'weekly_blog' ||
        !neverRanBlog ||
        nowDay === cfg.weeklyBlogDayOfWeek

      if (shouldAttemptWeekly) {
        blogResult = await runWeeklyBlogAutomation(store, { force })
      } else {
        blogResult = {
          ran: false,
          addedCount: 0,
          status: `Scheduled for weekday #${cfg.weeklyBlogDayOfWeek} (today is #${nowDay})`,
        }
      }
    }

    if ((newsResult?.addedCount || 0) > 0 || (blogResult?.addedCount || 0) > 0) {
      if (!Array.isArray(store.auditLogs)) store.auditLogs = []
      store.auditLogs.unshift({
        id: `aud_${Date.now()}_ed`,
        actorId: 'cron_editorial',
        actorName: 'Editorial Automation Cron',
        actorRole: 'SYSTEM',
        territoryId: 'territory_choutuppal',
        action: 'EDITORIAL_CRON_RUN',
        entityType: 'NewsAndBlog',
        entityId: 'editorial',
        details: `Daily News: +${newsResult?.addedCount || 0}, Weekly Blog: +${blogResult?.addedCount || 0}`,
        createdAt: new Date().toISOString(),
      })
      saveStore(store)
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      dailyNews: newsResult,
      weeklyBlog: blogResult,
    })
  } catch (err: any) {
    console.error('[Cron Editorial Error]:', err)
    return NextResponse.json({ success: false, error: err.message || 'Cron execution failed' }, { status: 500 })
  }
}
