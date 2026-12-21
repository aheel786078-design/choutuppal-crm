import { NextResponse } from 'next/server'
import { loadStore, FLAGSHIP_TERRITORY_ID } from '@/lib/store'
import { requireAuth } from '@/lib/auth-server'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const store = loadStore()
  const isSuper = auth.user.role === 'SUPER_ADMIN' || auth.user.role === 'PLATFORM_OPERATOR'
  const scopeByTerritory = <T extends { territoryId?: string }>(items: T[]) =>
    isSuper
      ? items
      : items.filter((x) => (x.territoryId || FLAGSHIP_TERRITORY_ID) === auth.user.territoryId)

  const contacts = scopeByTerritory(store.contacts || [])
  const deals = scopeByTerritory(store.deals || [])
  const tasks = scopeByTerritory(store.crmTasks || [])
  const messages = store.messages || []

  const hotThreshold = Number(store.settings?.crmLeadScoreHotThreshold) || 70
  const warmThreshold = Number(store.settings?.crmLeadScoreWarmThreshold) || 40

  const messagesByPhone = new Map<string, number>()
  for (const m of messages) {
    const cleanPhone = String(m.phone || '').replace(/\D/g, '').slice(-10)
    if (cleanPhone) {
      messagesByPhone.set(cleanPhone, (messagesByPhone.get(cleanPhone) || 0) + 1)
    }
  }

  const dealsByPhone = new Map<string, { count: number; value: number }>()
  for (const d of deals) {
    const cleanPhone = String(d.phone || '').replace(/\D/g, '').slice(-10)
    if (cleanPhone) {
      const prev = dealsByPhone.get(cleanPhone) || { count: 0, value: 0 }
      dealsByPhone.set(cleanPhone, { count: prev.count + 1, value: prev.value + (Number(d.value) || 0) })
    }
  }

  const tagCounts = new Map<string, number>()

  const scoredLeads = contacts.map((c) => {
    const cleanPhone = String(c.phone || '').replace(/\D/g, '').slice(-10)
    const msgCount = Math.max(messagesByPhone.get(cleanPhone) || 0, Number(c.messageCount) || 0)
    const dealInfo = dealsByPhone.get(cleanPhone) || { count: 0, value: 0 }

    let score = 20
    if (c.stage === 'WON') score += 50
    else if (c.stage === 'PROPOSAL') score += 40
    else if (c.stage === 'QUALIFIED' || c.stage === 'CONTACTED') score += 25
    else if (c.stage === 'LOST') score += 5
    else score += 10

    score += Math.min(20, msgCount * 4)
    score += Math.min(20, dealInfo.count * 12)

    const tags = Array.isArray(c.tags) ? c.tags : []
    for (const tag of tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1)
      if (/vip|hot|real estate|featured|urgent/i.test(tag)) score += 10
    }

    const boundedScore = Math.min(100, Math.max(5, score))
    const temperature: 'HOT' | 'WARM' | 'COLD' =
      boundedScore >= hotThreshold ? 'HOT' : boundedScore >= warmThreshold ? 'WARM' : 'COLD'

    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      stage: c.stage,
      tags,
      source: c.listingTitle ? 'Directory' : 'WhatsApp',
      score: boundedScore,
      temperature,
      messagesCount: msgCount,
      dealValue: dealInfo.value,
      lastMessageAt: c.lastContactAt || c.createdAt,
    }
  })

  scoredLeads.sort((a, b) => b.score - a.score)

  const hotCount = scoredLeads.filter((l) => l.temperature === 'HOT').length
  const warmCount = scoredLeads.filter((l) => l.temperature === 'WARM').length
  const coldCount = scoredLeads.filter((l) => l.temperature === 'COLD').length
  const avgScore =
    scoredLeads.length > 0
      ? Math.round(scoredLeads.reduce((acc, l) => acc + l.score, 0) / scoredLeads.length)
      : 0

  const stageMap = new Map<string, { count: number; value: number }>()
  for (const d of deals) {
    const st = d.stage || 'NEW_LEAD'
    const prev = stageMap.get(st) || { count: 0, value: 0 }
    stageMap.set(st, { count: prev.count + 1, value: prev.value + (Number(d.value) || 0) })
  }

  const pipelineFunnel = Array.from(stageMap.entries()).map(([stage, info]) => ({
    stage,
    count: info.count,
    value: info.value,
  }))

  const wonDealsCount = deals.filter((d) => d.status === 'WON' || d.stage === 'WON').length
  const winRate = deals.length > 0 ? Math.round((wonDealsCount / deals.length) * 100) : 0

  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED').length
  const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0

  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([tag, count]) => ({ tag, count }))

  return NextResponse.json({
    success: true,
    summary: {
      totalLeads: scoredLeads.length,
      avgScore,
      hotCount,
      warmCount,
      coldCount,
      hotThreshold,
      warmThreshold,
      totalDeals: deals.length,
      winRate,
      totalDealValue: deals.reduce((s, d) => s + (Number(d.value) || 0), 0),
      totalTasks: tasks.length,
      completedTasks,
      taskCompletionRate,
      totalMessages: messages.length,
    },
    pipelineFunnel,
    topTags,
    priorityLeads: scoredLeads.slice(0, 25),
  })
}
