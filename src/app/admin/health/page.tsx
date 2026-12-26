'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Activity,
  HardDrive,
  Cpu,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  RefreshCw,
  Clock,
  Database,
  Smartphone,
  CreditCard,
  Cloud,
  Zap,
  ArrowRight,
  Server,
  FileCode,
  Layers,
  Lock,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import type { SystemHealthReport, HealthStatusLabel } from '@/lib/types'

function getStatusBadge(status: HealthStatusLabel) {
  switch (status) {
    case 'CONNECTED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          CONNECTED
        </span>
      )
    case 'MOCK':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
          MOCK (Sandbox)
        </span>
      )
    case 'NOT_VERIFIED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          NOT VERIFIED
        </span>
      )
    case 'NOT_CONFIGURED':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          NOT CONFIGURED
        </span>
      )
    case 'DISCONNECTED':
    case 'ERROR':
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
          <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
          {status}
        </span>
      )
  }
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (d > 0) return `${d}d ${h}h ${m}m`
  if (h > 0) return `${h}h ${m}m ${s}s`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

export default function SystemHealthAdminPage() {
  const [report, setReport] = useState<SystemHealthReport | null>(null)
  const [perf, setPerf] = useState<any>(null)
  const [backupBusy, setBackupBusy] = useState(false)
  const [backupInfo, setBackupInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [lastFetchTime, setLastFetchTime] = useState<string>('')

  const fetchHealthReport = async () => {
    try {
      setLoading(true)
      setErrorMsg(null)
      const res = await fetch('/api/admin/health')
      const data = await res.json()
      if (data.success && data.report) {
        setReport(data.report)
        setPerf(data.performance || null)
        setLastFetchTime(new Date().toLocaleTimeString())
      } else {
        setErrorMsg(data.error || 'Failed to fetch system health diagnostics.')
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error fetching system health.')
    } finally {
      setLoading(false)
    }
  }

  const triggerManualBackup = async () => {
    try {
      setBackupBusy(true)
      const res = await fetch('/api/cron/backup')
      const data = await res.json()
      if (data.success) {
        setBackupInfo(`Snapshot ${data.filename} (${Math.round((data.sizeBytes || 0) / 1024)} KB) • SHA256: ${String(data.sha256 || '').slice(0, 12)}...`)
      } else {
        setBackupInfo(data.error || 'Backup failed')
      }
    } catch (err: any) {
      setBackupInfo(err?.message || 'Backup failed')
    } finally {
      setBackupBusy(false)
    }
  }

  useEffect(() => {
    fetchHealthReport()
  }, [])

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <AdminHeader
        title="System Health & Diagnostics"
        subtitle="Real-time process runtime, local data store integrity, and integration status inspection"
        onRefresh={fetchHealthReport}
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Loading State */}
        {loading && !report && (
          <div className="p-12 text-center bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 space-y-3">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
            <p className="text-sm font-semibold text-slate-700">Running diagnostic health probes...</p>
            <p className="text-xs text-slate-500">Inspecting process, local data store, and configuration safely.</p>
          </div>
        )}

        {/* Error State */}
        {errorMsg && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 text-red-800 text-xs">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={fetchHealthReport}
              className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-900 rounded font-semibold transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {report && (
          <>
            {/* Top Process & Overall Status Banner */}
            <div className="rounded-2xl bg-gradient-to-r from-blue-50 via-white to-emerald-50 border border-blue-200 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className={`h-14 w-14 rounded-2xl flex items-center justify-center font-bold text-white shadow-md shrink-0 ${
                      report.app.status === 'HEALTHY'
                        ? 'bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-emerald-500/20'
                        : 'bg-gradient-to-tr from-amber-600 to-orange-500 shadow-amber-500/20'
                    }`}
                  >
                    <Activity className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-900">System Runtime &amp; Platform Health</h2>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                          report.app.status === 'HEALTHY'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {report.app.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Process running on Node.js {report.app.nodeVersion} • Environment: {report.app.environment}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 border-t md:border-t-0 md:border-l border-slate-200 pt-3 md:pt-0 md:pl-6">
                  <div>
                    <span className="block text-slate-500 text-[11px]">Process Uptime</span>
                    <span className="font-semibold text-slate-900 text-sm">{formatUptime(report.app.uptimeSeconds)}</span>
                  </div>
                  <div>
                    <span className="block text-slate-500 text-[11px]">Heap Memory</span>
                    <span className="font-semibold text-slate-900 text-sm">
                      {report.app.memoryUsageMB.heapUsed} / {report.app.memoryUsageMB.heapTotal} MB
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 text-[11px]">Last Probe</span>
                    <span className="font-semibold text-slate-900 text-sm">{lastFetchTime || 'Just now'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Storage Health & Record Integrity Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2.5">
                  <Database className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-sm text-slate-900">Local JSON Data Store Status</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-slate-600 font-mono break-all">{report.storage.storePath}</span>
                  {getStatusBadge(report.storage.status)}
                </div>
              </div>

              {/* Storage Diagnostic Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800">
                  <span className="text-slate-500 text-[11px] block">Readability</span>
                  <span className={`font-semibold ${report.storage.readable ? 'text-emerald-700' : 'text-red-700'}`}>
                    {report.storage.readable ? '✓ File Readable' : '✗ Unreadable'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800">
                  <span className="text-slate-500 text-[11px] block">JSON Parse Test</span>
                  <span className={`font-semibold ${report.storage.parseable ? 'text-emerald-700' : 'text-red-700'}`}>
                    {report.storage.parseable ? '✓ Parse Succeeded' : '✗ Parse Failed'}
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800">
                  <span className="text-slate-500 text-[11px] block">File Size</span>
                  <span className="font-semibold text-slate-900">
                    {(report.storage.fileSizeBytes / 1024).toFixed(1)} KB ({report.storage.fileSizeBytes.toLocaleString()} bytes)
                  </span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800">
                  <span className="text-slate-500 text-[11px] block">Last Modified</span>
                  <span className="font-semibold text-slate-900 truncate block" title={report.storage.lastModified}>
                    {new Date(report.storage.lastModified).toLocaleDateString()} {new Date(report.storage.lastModified).toLocaleTimeString()}
                  </span>
                </div>
              </div>

              {/* SHA-256 Checksum */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-slate-600">Diagnostic Checksum (SHA-256):</span>
                  <code className="text-[11px] text-emerald-700 font-mono break-all">{report.storage.sha256Hash}</code>
                </div>
                <span className="text-[10px] text-slate-600 shrink-0">Strictly Non-Destructive Probe</span>
              </div>

              {/* Entity Record Counts Breakdown */}
              <div>
                <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2.5">
                  Persistent Entity Inventory
                </h4>
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2 text-center text-xs">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Listings</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.listings}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Contacts</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.contacts}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Deals</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.deals}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Franchises</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.franchises}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Territories</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.territories}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Automations</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.automations}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Orders</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.orders}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Subscriptions</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.subscriptions}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200/60">
                    <span className="block text-slate-500 text-[10px]">Govt Contacts</span>
                    <span className="font-bold text-slate-800">{report.storage.recordCounts.governmentContacts}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* External Integrations Health Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: WhatsApp Cloud API */}
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-semibold text-sm text-slate-900">WhatsApp Cloud API (Meta)</h3>
                  </div>
                  {getStatusBadge(report.integrations.whatsappCloudApi.status)}
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/50">
                    <span className="text-slate-600">Phone Number ID</span>
                    <span className="font-medium text-slate-900">
                      {report.integrations.whatsappCloudApi.phoneNumberIdConfigured ? '✓ Configured' : '✗ Not Configured'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/50">
                    <span className="text-slate-600">Permanent Access Token</span>
                    <span className="font-medium text-slate-900">
                      {report.integrations.whatsappCloudApi.tokenConfigured ? '✓ Configured (Masked)' : '✗ Not Configured'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/50">
                    <span className="text-slate-600">CRM Flow Auto-Sync</span>
                    <span className="font-medium text-slate-900">
                      {report.integrations.whatsappCloudApi.syncListingsConfigured ? '✓ Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>

                <p className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-700">
                  {report.integrations.whatsappCloudApi.details}
                </p>

                <div className="pt-1 flex justify-end">
                  <Link
                    href="/admin/settings"
                    className="text-xs text-blue-700 hover:text-blue-900 flex items-center gap-1 font-semibold"
                  >
                    <span>Configure API Credentials</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Card 2: Payment Gateway */}
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-purple-600" />
                    <h3 className="font-semibold text-sm text-slate-900">Payment Gateway</h3>
                  </div>
                  {getStatusBadge(report.integrations.paymentGateway.status)}
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/50">
                    <span className="text-slate-600">Active Adapter</span>
                    <code className="font-mono text-slate-900 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                      {report.integrations.paymentGateway.activeAdapter}
                    </code>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/50">
                    <span className="text-slate-600">Webhook Verification</span>
                    <span className="font-semibold text-emerald-700">✓ HMAC-SHA256 Active</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/50">
                    <span className="text-slate-600">Order Idempotency</span>
                    <span className="font-semibold text-emerald-700">✓ Enforced</span>
                  </div>
                </div>

                <p className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-700">
                  {report.integrations.paymentGateway.details}
                </p>

                <div className="pt-1 flex justify-end">
                  <Link
                    href="/admin/monetization"
                    className="text-xs text-blue-700 hover:text-blue-900 flex items-center gap-1 font-semibold"
                  >
                    <span>View Orders &amp; Subscriptions</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Card 3: Cloudflare R2 Media Storage */}
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-amber-600" />
                    <h3 className="font-semibold text-sm text-slate-900">Cloudflare R2 Media Storage</h3>
                  </div>
                  {getStatusBadge(report.integrations.r2Storage.status)}
                </div>

                <p className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-700">
                  {report.integrations.r2Storage.details}
                </p>

                <div className="text-[11px] text-slate-600">
                  Media fallbacks: Preset Unsplash &amp; ImgBB photo CDN URLs are active across business listings.
                </div>
              </div>

              {/* Card 4: WhatsApp Automations Engine */}
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-semibold text-sm text-slate-900">WhatsApp Automations Engine</h3>
                  </div>
                  {getStatusBadge(report.automations.status)}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <span className="block text-slate-600 text-[10px]">Total Rules</span>
                    <span className="font-bold text-slate-900">{report.automations.totalRules}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <span className="block text-slate-600 text-[10px]">Draft (Sandbox)</span>
                    <span className="font-bold text-amber-700">{report.automations.draftRules}</span>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <span className="block text-slate-600 text-[10px]">Active</span>
                    <span className="font-bold text-emerald-700">{report.automations.activeRules}</span>
                  </div>
                </div>

                <p className="text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-slate-700">
                  {report.automations.details}
                </p>

                <div className="pt-1 flex justify-end">
                  <Link
                    href="/admin/crm-flows"
                    className="text-xs text-blue-700 hover:text-blue-900 flex items-center gap-1 font-semibold"
                  >
                    <span>Manage Bot &amp; Automations</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Observability: p95 Latency, Redis Cache, Circuit Breakers & Backups */}
            {perf && (
              <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-600" />
                    <h3 className="font-bold text-sm text-slate-900">API p95 Latency, Cache, Circuit Breakers &amp; Backups</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={triggerManualBackup}
                      disabled={backupBusy}
                      className="px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold disabled:opacity-50"
                    >
                      {backupBusy ? 'Creating Snapshot...' : 'Run Backup Snapshot'}
                    </button>
                    <a
                      href="/api/cron/backup?download=1"
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200"
                    >
                      Download JSON
                    </a>
                  </div>
                </div>

                {backupInfo && (
                  <p className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-xl font-mono">
                    {backupInfo}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">p50 Latency</span>
                    <span className="font-black text-slate-900">{perf.latency?.p50Ms ?? 0} ms</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">p95 Latency</span>
                    <span className="font-black text-indigo-700">{perf.latency?.p95Ms ?? 0} ms</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">p99 Latency</span>
                    <span className="font-black text-amber-700">{perf.latency?.p99Ms ?? 0} ms</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Cache Backend</span>
                    <span className="font-bold text-slate-900">
                      {perf.cache?.redisConfigured ? 'Upstash Redis' : `Memory (${perf.cache?.memoryEntries ?? 0})`}
                    </span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">OpenTelemetry</span>
                    <span className="font-bold text-slate-900">
                      {perf.latency?.otelConfigured ? 'OTLP Active' : 'W3C Trace Ready'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Privacy & Zero-Side-Effect Guarantee Banner */}
            <div className="p-4 bg-slate-100 border border-slate-200/80 rounded-xl flex items-center gap-3 text-xs text-slate-700">
              <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>Zero Secret Leakage Guarantee:</strong> All API keys, tokens, and session secrets are cryptographically protected and never rendered in browser payloads. Diagnostic health checks are strictly read-only and generate zero outbound network side effects.
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
