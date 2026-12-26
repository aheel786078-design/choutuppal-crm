import { NextResponse } from 'next/server'
import { loadStore, saveStore } from '@/lib/store'
import { requireSuperAdmin } from '@/lib/auth-server'
import {
  buildListingSyndicationPayload,
  buildNewsSyndicationPayload,
  persistSocialSettingsToSupabase,
  restoreSocialSettingsFromSupabase,
  syndicatePublishedContent,
} from '@/lib/social-syndication'
import { fetchWithTimeout } from '@/lib/fetch-with-timeout'
import { withTelemetry } from '@/lib/telemetry'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  return withTelemetry('/api/admin/social-syndicate', req, async () => {
    try {
      const auth = await requireSuperAdmin(req)
      if (auth.errorResponse) return auth.errorResponse

      const body = await req.json().catch(() => ({}))
      const action = String(body.action || 'syndicate_post')

      const store = loadStore()
      await restoreSocialSettingsFromSupabase(store)
      if (!store.settings) store.settings = {} as any

      // 1. Register Telegram Webhook cleanly from Admin UI
      if (action === 'register_telegram_webhook') {
        const botToken = (
          (body.telegramBotToken && !String(body.telegramBotToken).includes('...') ? String(body.telegramBotToken).trim() : '') ||
          store.settings.telegramBotToken ||
          process.env.TELEGRAM_BOT_TOKEN ||
          ''
        ).trim()

        if (!botToken) {
          return NextResponse.json(
            { success: false, error: 'Telegram Bot Token is required before registering webhook.' },
            { status: 400 }
          )
        }

        const secret =
          (typeof body.telegramWebhookSecret === 'string' ? body.telegramWebhookSecret.trim() : '') ||
          store.settings.telegramWebhookSecret ||
          `tg_sec_${Math.random().toString(36).slice(2, 10)}`

        store.settings.telegramBotToken = botToken
        store.settings.telegramWebhookSecret = secret
        saveStore(store)
        await persistSocialSettingsToSupabase(store)

        const webhookUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://choutuppal.in'}/api/webhooks/telegram`
        const tgRes = await fetchWithTimeout(
          `https://api.telegram.org/bot${botToken}/setWebhook`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url: webhookUrl,
              secret_token: secret,
              allowed_updates: ['channel_post', 'message'],
            }),
          },
          7000
        )
        const tgData = await tgRes.json().catch(() => ({}))
        if (!tgRes.ok || !tgData.ok) {
          return NextResponse.json(
            { success: false, error: tgData?.description || 'Telegram setWebhook failed' },
            { status: 400 }
          )
        }

        return NextResponse.json({
          success: true,
          message: `Telegram Webhook connected! Add your bot as Admin in your Telegram Channel to auto-sync to ${webhookUrl}`,
          webhookUrl,
        })
      }

      // 2. Test 1-Tap WhatsApp Channel Ready-to-Forward Card + Social check
      if (action === 'test_forward_card') {
        const res = await syndicatePublishedContent(
          {
            contentType: 'news',
            title: 'చౌటుప్పల్ యాప్ — జీరో రిస్క్ సోషల్ మీడియా & ఛానల్ ఆటోమేషన్ లైవ్!',
            summary: 'Facebook, Instagram మరియు WhatsApp Channel Ready-to-Forward కార్డు పరీక్ష విజయవంతమైంది.',
            url: 'https://choutuppal.in/news',
            imageUrl: 'https://choutuppal.in/assets/choutuppal-app-banner.jpg',
            tags: ['Choutuppal', 'ChoutuppalApp'],
          },
          store,
          { force: true }
        )

        return NextResponse.json({
          success: true,
          message: `Test dispatched — FB: ${res.fbStatus} | IG: ${res.igStatus} | WA Forward Card: ${res.waStatus}`,
          result: res,
          logs: store.settings.socialPublishLogs || [],
        })
      }

      // 3. Syndicate specific News / Blog / Listing item on demand
      const { itemType = 'news', id } = body
      if (itemType === 'listing') {
        const listing = (store.listings || []).find((l) => l.id === id)
        if (!listing) {
          return NextResponse.json({ success: false, error: 'Listing not found' }, { status: 404 })
        }
        const res = await syndicatePublishedContent(buildListingSyndicationPayload(listing), store, { force: true })
        return NextResponse.json({ success: true, result: res, logs: store.settings.socialPublishLogs || [] })
      }

      const newsItem = (store.news || []).find((n) => n.id === id)
      if (!newsItem) {
        return NextResponse.json({ success: false, error: 'Article not found' }, { status: 404 })
      }
      const res = await syndicatePublishedContent(buildNewsSyndicationPayload(newsItem), store, { force: true })
      return NextResponse.json({ success: true, result: res, logs: store.settings.socialPublishLogs || [] })
    } catch (err: any) {
      return NextResponse.json({ success: false, error: err?.message || 'Syndication failed' }, { status: 500 })
    }
  })
}
