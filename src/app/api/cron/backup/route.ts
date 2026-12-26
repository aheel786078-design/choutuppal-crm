import crypto from 'crypto'
import { NextResponse } from 'next/server'
import { loadStore, logAuditEvent } from '@/lib/store'
import { requireSuperAdmin } from '@/lib/auth-server'
import { isR2Configured, uploadBufferToR2 } from '@/lib/r2-storage'
import { cacheSet } from '@/lib/redis-cache'
import { withTelemetry } from '@/lib/telemetry'

export const dynamic = 'force-dynamic'

function isAuthorizedCron(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET
  const authHeader = req.headers.get('authorization') || ''
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) return true
  if (req.headers.get('x-vercel-cron') === '1') return true
  return false
}

export async function GET(req: Request) {
  return withTelemetry('/api/cron/backup', req, async () => {
    if (!isAuthorizedCron(req)) {
      const auth = await requireSuperAdmin(req)
      if (auth.errorResponse) return auth.errorResponse
    }

    const store = loadStore()
    const snapshot = {
      exportedAt: new Date().toISOString(),
      schemaVersion: '2.0.0',
      counts: {
        listings: store.listings?.length || 0,
        contacts: store.contacts?.length || 0,
        deals: store.deals?.length || 0,
        messages: store.messages?.length || 0,
        news: store.news?.length || 0,
        stories: store.stories?.length || 0,
      },
      data: store,
    }

    const payloadJson = JSON.stringify(snapshot)
    const sha256 = crypto.createHash('sha256').update(payloadJson).digest('hex')
    const dateTag = new Date().toISOString().slice(0, 10)
    const filename = `backup-${dateTag}.json`

    let r2Url: string | null = null
    if (isR2Configured) {
      r2Url = await uploadBufferToR2(
        Buffer.from(payloadJson, 'utf-8'),
        filename,
        'application/json'
      )
    }

    await cacheSet(
      'backup:latest_meta',
      {
        exportedAt: snapshot.exportedAt,
        sha256,
        sizeBytes: Buffer.byteLength(payloadJson, 'utf-8'),
        r2Uploaded: Boolean(r2Url),
        counts: snapshot.counts,
      },
      86400 * 7
    )

    logAuditEvent({
      actorId: 'SYSTEM_CRON',
      actorName: 'Automated Backup Cron',
      actorRole: 'SUPER_ADMIN',
      action: 'system.backup_created',
      entityType: 'system',
      entityId: filename,
      outcome: 'SUCCESS',
      details: `Automated backup completed (${Buffer.byteLength(payloadJson, 'utf-8')} bytes, R2: ${Boolean(r2Url)})`,
      territoryId: 'territory_choutuppal',
      metadata: { sha256, r2Uploaded: Boolean(r2Url) },
    })

    const { searchParams } = new URL(req.url)
    if (searchParams.get('download') === '1') {
      return new NextResponse(payloadJson, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'X-Backup-Sha256': sha256,
        },
      })
    }

    return NextResponse.json({
      success: true,
      exportedAt: snapshot.exportedAt,
      filename,
      sha256,
      sizeBytes: Buffer.byteLength(payloadJson, 'utf-8'),
      r2Uploaded: Boolean(r2Url),
      r2Url,
      counts: snapshot.counts,
    })
  })
}
