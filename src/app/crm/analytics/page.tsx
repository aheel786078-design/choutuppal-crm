'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Flame,
  TrendingUp,
  Users,
  Download,
  Phone,
  MessageSquare,
  CheckCircle2,
  Loader2,
  Settings,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'

interface AnalyticsResponse {
  success: boolean
  summary: {
    totalLeads: number
    avgScore: number
    hotCount: number
    warmCount: number
    coldCount: number
    hotThreshold: number
    warmThreshold: number
    totalDeals: number
    winRate: number
    totalDealValue: number
    totalTasks: number
    completedTasks: number
    taskCompletionRate: number
    totalMessages: number
  }
  pipelineFunnel: Array<{ stage: string; count: number; value: number }>
  topTags: Array<{ tag: string; count: number }>
  priorityLeads: Array<{
    id: string
    name: string
    phone: string
    stage: string
    tags: string[]
    source: string
    score: number
    temperature: 'HOT' | 'WARM' | 'COLD'
    messagesCount: number
    dealValue: number
  }>
}

export default function CRMAnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [tempFilter, setTempFilter] = useState<'ALL' | 'HOT' | 'WARM' | 'COLD'>('ALL')

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/crm/analytics')
      const json = await res.json()
      if (json.success) setData(json)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const exportCsv = () => {
    if (!data?.priorityLeads?.length) return
    const headers = ['Name', 'Phone', 'Stage', 'Score', 'Temperature', 'Messages', 'DealValue', 'Tags']
    const rows = data.priorityLeads.map((l) => [
      `"${(l.name || '').replace(/"/g, '""')}"`,
      l.phone,
      l.stage,
      l.score,
      l.temperature,
      l.messagesCount,
      l.dealValue,
      `"${l.tags.join(', ')}"`,
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `choutuppal-crm-lead-scores-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const leads = (data?.priorityLeads || []).filter(
    (l) => tempFilter === 'ALL' || l.temperature === tempFilter
  )

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50">
      <AdminHeader
        title="CRM Analytics, Lead Scoring & Conversion Reports"
        subtitle="Automatic Hot/Warm/Cold scoring based on WhatsApp engagement, deal value, tags & pipeline stage"
        onRefresh={fetchAnalytics}
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto w-full">
        {loading || !data ? (
          <div className="p-12 flex items-center justify-center gap-2 text-slate-500 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
            <span>Computing live lead scores &amp; funnel analytics...</span>
          </div>
        ) : (
          <>
            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-rose-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-rose-700">
                  <span>Hot Leads (Score &ge;{data.summary.hotThreshold})</span>
                  <Flame className="w-4 h-4" />
                </div>
                <p className="text-3xl font-black text-slate-900 mt-2">{data.summary.hotCount}</p>
                <p className="text-[11px] text-slate-500 mt-1">Ready for immediate follow-up</p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-blue-700">
                  <span>Avg Lead Score</span>
                  <Users className="w-4 h-4" />
                </div>
                <p className="text-3xl font-black text-slate-900 mt-2">{data.summary.avgScore}/100</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {data.summary.warmCount} Warm • {data.summary.coldCount} Cold
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>Deal Win Rate</span>
                  <TrendingUp className="w-4 h-4" />
                </div>
                <p className="text-3xl font-black text-slate-900 mt-2">{data.summary.winRate}%</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Pipeline Value: ₹{data.summary.totalDealValue.toLocaleString('en-IN')}
                </p>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-indigo-700">
                  <span>Task Completion</span>
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <p className="text-3xl font-black text-slate-900 mt-2">
                  {data.summary.taskCompletionRate}%
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  {data.summary.completedTasks} of {data.summary.totalTasks} follow-ups done
                </p>
              </div>
            </div>

            {/* Pipeline Funnel & Top Tags */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900">Sales Pipeline Funnel</h3>
                  <Link href="/crm/pipelines" className="text-xs font-bold text-blue-600 hover:underline">
                    Open Kanban &rarr;
                  </Link>
                </div>
                <div className="space-y-3">
                  {data.pipelineFunnel.map((row) => {
                    const maxCount = Math.max(1, ...data.pipelineFunnel.map((r) => r.count))
                    const pct = Math.round((row.count / maxCount) * 100)
                    return (
                      <div key={row.stage} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-700">{row.stage}</span>
                          <span className="text-slate-500 font-semibold">
                            {row.count} deals • ₹{row.value.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-blue-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900">Lead Segments &amp; Scoring Rules</h3>
                  <Link
                    href="/crm/settings"
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                  >
                    <Settings className="w-3.5 h-3.5" /> Tune Rules
                  </Link>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {data.topTags.length === 0 ? (
                    <p className="text-xs text-slate-400">No tags assigned to contacts yet.</p>
                  ) : (
                    data.topTags.map((t) => (
                      <span
                        key={t.tag}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        #{t.tag} ({t.count})
                      </span>
                    ))
                  )}
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-xs text-slate-600 space-y-1">
                  <p className="font-bold text-slate-800">Scoring Thresholds:</p>
                  <p>🔥 Hot Lead: Score &ge; {data.summary.hotThreshold}</p>
                  <p>🌤️ Warm Lead: Score {data.summary.warmThreshold} – {data.summary.hotThreshold - 1}</p>
                  <p>❄️ Cold Lead: Score &lt; {data.summary.warmThreshold}</p>
                </div>
              </div>
            </div>

            {/* Scored Priority Leads Table */}
            <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 mr-2">Priority Lead Scoring</h3>
                  {(['ALL', 'HOT', 'WARM', 'COLD'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setTempFilter(k)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                        tempFilter === k
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={exportCsv}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Export Lead Scores CSV
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {leads.map((lead) => {
                  const cleanPhone = (lead.phone || '').replace(/\D/g, '').slice(-10)
                  return (
                    <div
                      key={lead.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              lead.temperature === 'HOT'
                                ? 'bg-rose-100 text-rose-800'
                                : lead.temperature === 'WARM'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {lead.temperature} ({lead.score})
                          </span>
                          <span className="font-bold text-xs sm:text-sm text-slate-900">
                            {lead.name}
                          </span>
                          <span className="text-xs font-mono text-slate-500">{lead.phone}</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Stage: <strong>{lead.stage}</strong> • Chats: {lead.messagesCount} • Deal
                          Value: ₹{lead.dealValue.toLocaleString('en-IN')}
                        </p>
                      </div>

                      {cleanPhone && (
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${cleanPhone}`}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Phone className="w-3.5 h-3.5 text-blue-600" /> Call
                          </a>
                          <a
                            href={`https://wa.me/91${cleanPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-xl bg-[#25D366] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
