'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  Zap,
  Search,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Tag,
  MessageSquare,
  Clock,
  RefreshCw,
  X,
  FileText,
  AlertTriangle,
  Play,
  Pause,
  Trash2,
  PlayCircle,
  Terminal,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react'
import { AutomationRule, AutomationRuleStatus } from '@/lib/types'
import { AdminHeader } from '@/components/admin/admin-header'

function formatEnumLabel(val: string) {
  return (val || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function CRMAutomationsPage() {
  const [automations, setAutomations] = useState<AutomationRule[]>([])
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    draft: 0,
    paused: 0,
    disabled: 0,
    unsupported: 0,
  })
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [importCsvText, setImportCsvText] = useState('')
  const [previewResult, setPreviewResult] = useState<any>(null)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  // Dry-Run Simulator State
  const [showSimulator, setShowSimulator] = useState(true)
  const [simMessage, setSimMessage] = useState('doctor clinic')
  const [simPhone, setSimPhone] = useState('919441348175')
  const [simContactName, setSimContactName] = useState('Ravi Kumar')
  const [simIncludeDrafts, setSimIncludeDrafts] = useState(true)
  const [simLoading, setSimLoading] = useState(false)
  const [simResult, setSimResult] = useState<any>(null)
  const [simError, setSimError] = useState<string | null>(null)

  const handleRunDryRun = async (msgOverride?: string) => {
    const textToTest = msgOverride !== undefined ? msgOverride : simMessage
    if (!textToTest.trim()) {
      setSimError('Please enter message text to test.')
      return
    }
    setSimLoading(true)
    setSimError(null)
    try {
      const res = await fetch('/api/crm/automations/dry-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageText: textToTest.trim(),
          phone: simPhone.trim() || '919441348175',
          contactName: simContactName.trim() || undefined,
          simulateDrafts: simIncludeDrafts,
        }),
      })
      const data = await res.json()
      if (data.success && data.evaluation) {
        setSimResult(data)
      } else {
        setSimError(data.error || 'Dry-run evaluation failed.')
      }
    } catch (err: any) {
      setSimError('Network error connecting to dry-run API.')
    } finally {
      setSimLoading(false)
    }
  }

  const loadAutomations = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/crm/automations')
      const data = await res.json()
      if (data.success && Array.isArray(data.automations)) {
        setAutomations(data.automations)
        if (data.summary) {
          setSummary(data.summary)
        }
      } else {
        setErrorMsg(data.error || 'Failed to load automations.')
      }
    } catch (err: any) {
      console.error('[Automations UI] Fetch error:', err)
      setErrorMsg('Network error connecting to automations API.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAutomations()
  }, [loadAutomations])

  const handlePreviewImport = async () => {
    if (!importCsvText.trim()) {
      setImportError('Please paste CSV content to preview.')
      return
    }
    setImporting(true)
    setImportError(null)
    setPreviewResult(null)

    try {
      const res = await fetch('/api/crm/automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csvContent: importCsvText,
          dryRun: true,
        }),
      })
      const data = await res.json()
      if (data.success && data.preview) {
        setPreviewResult(data.preview)
      } else {
        setImportError(data.error || 'Failed to preview CSV import.')
      }
    } catch (err: any) {
      setImportError('Network error previewing CSV import.')
    } finally {
      setImporting(false)
    }
  }

  const handleConfirmImport = async () => {
    if (!importCsvText.trim()) return
    setImporting(true)
    setImportError(null)

    try {
      const res = await fetch('/api/crm/automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csvContent: importCsvText,
          dryRun: false,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setIsImportModalOpen(false)
        setImportCsvText('')
        setPreviewResult(null)
        loadAutomations()
      } else {
        setImportError(data.error || 'Failed to confirm CSV import.')
      }
    } catch (err: any) {
      setImportError('Network error saving automation rules.')
    } finally {
      setImporting(false)
    }
  }

  const handleToggleStatus = async (rule: AutomationRule) => {
    const nextStatus: AutomationRuleStatus =
      rule.status === 'active' ? 'paused' : rule.status === 'paused' ? 'active' : 'active'

    try {
      const res = await fetch('/api/crm/automations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: rule.id,
          status: nextStatus,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setAutomations((prev) =>
          prev.map((r) => (r.id === rule.id ? { ...r, status: nextStatus, isActive: nextStatus === 'active' } : r))
        )
      } else {
        alert(data.error || 'Failed to update rule status.')
      }
    } catch (err) {
      alert('Network error updating rule status.')
    }
  }

  const handleDeleteRule = async (rule: AutomationRule) => {
    if (!confirm(`Are you sure you want to delete rule "${rule.name}"?`)) return

    try {
      const res = await fetch(`/api/crm/automations?id=${encodeURIComponent(rule.id)}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (data.success) {
        setAutomations((prev) => prev.filter((r) => r.id !== rule.id))
      } else {
        alert(data.error || 'Failed to delete rule.')
      }
    } catch (err) {
      alert('Network error deleting rule.')
    }
  }

  const filteredRules = automations.filter((rule) => {
    const matchesSearch =
      rule.name.toLowerCase().includes(search.toLowerCase()) ||
      rule.triggerValue.toLowerCase().includes(search.toLowerCase()) ||
      rule.actionValue.toLowerCase().includes(search.toLowerCase()) ||
      (rule.description && rule.description.toLowerCase().includes(search.toLowerCase()))

    const matchesStatus =
      statusFilter === 'ALL' ||
      rule.status === statusFilter

    return matchesSearch && matchesStatus
  })

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50 text-slate-900">
      <AdminHeader
        title="WhatsApp Automations & Trigger Rules"
        subtitle="Manage keyword triggers, auto-tagging, listing recommendations, and dry-run testing"
        onRefresh={loadAutomations}
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border border-slate-200/80 p-4 rounded-2xl shadow-sm text-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-50 text-amber-700 rounded-xl border border-amber-200">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Keyword Rules Catalogue ({automations.length})
              </h2>
              <p className="text-[11px] text-slate-600">
                Persistent auto-reply triggers, category cards, and CRM lead tagging.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setPreviewResult(null)
                setImportError(null)
                setIsImportModalOpen(true)
              }}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Import CSV (Preview / Confirm)</span>
            </button>

            <a
              href="/csv/sample_automations.csv"
              download="sample_automations.csv"
              className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold border border-slate-200 flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Template CSV</span>
            </a>
          </div>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={loadAutomations}
              className="bg-rose-100 hover:bg-rose-200 text-rose-900 px-3 py-1 rounded font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200/80 p-3 rounded-2xl shadow-sm text-slate-900">
            <span className="text-[11px] text-slate-600 font-medium">Total Rules</span>
            <div className="text-lg font-bold text-slate-900 mt-0.5">{summary.total || automations.length}</div>
          </div>
          <div className="bg-white border border-slate-200/80 p-3 rounded-2xl shadow-sm text-slate-900">
            <span className="text-[11px] text-slate-600 font-medium">Draft Rules</span>
            <div className="text-lg font-bold text-amber-700 mt-0.5">{summary.draft}</div>
          </div>
          <div className="bg-white border border-slate-200/80 p-3 rounded-2xl shadow-sm text-slate-900">
            <span className="text-[11px] text-slate-600 font-medium">Active Rules</span>
            <div className="text-lg font-bold text-emerald-700 mt-0.5">{summary.active}</div>
          </div>
          <div className="bg-white border border-slate-200/80 p-3 rounded-2xl shadow-sm text-slate-900">
            <span className="text-[11px] text-slate-600 font-medium">Paused Rules</span>
            <div className="text-lg font-bold text-slate-700 mt-0.5">{summary.paused}</div>
          </div>
          <div className="bg-white border border-slate-200/80 p-3 rounded-2xl shadow-sm text-slate-900">
            <span className="text-[11px] text-slate-600 font-medium">Disabled / Unsupported</span>
            <div className="text-lg font-bold text-rose-700 mt-0.5">{summary.disabled + summary.unsupported}</div>
          </div>
        </div>

        {/* Rule Evaluator & Dry-Run Simulator Panel */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm text-slate-900">
          <div
            onClick={() => setShowSimulator(!showSimulator)}
            className="flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100/80 cursor-pointer border-b border-slate-200 transition-colors gap-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-slate-900 tracking-wide">
                    Rule Evaluator &amp; Dry-Run Simulator
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3 h-3" />
                    Sandbox Safe (0 Dispatches)
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Test incoming WhatsApp messages against your rules catalog and preview rendered template responses.
                </p>
              </div>
            </div>
            <button className="text-slate-500 hover:text-slate-900 p-1">
              {showSimulator ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showSimulator && (
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Simulator Input Controls (5 cols) */}
                <div className="lg:col-span-5 space-y-3.5 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Simulated Inbound Message Text *
                    </label>
                    <textarea
                      rows={3}
                      value={simMessage}
                      onChange={(e) => setSimMessage(e.target.value)}
                      placeholder="e.g. doctor clinic, hi police, hospital, namaste..."
                      className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-amber-500 font-mono"
                    />
                    {/* Quick Suggestion Pills */}
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-600">Quick tests:</span>
                      {['doctor clinic', 'hi police', 'namaste', 'hospital', 'real estate', 'shops near me'].map((pill) => (
                        <button
                          key={pill}
                          type="button"
                          onClick={() => {
                            setSimMessage(pill)
                            handleRunDryRun(pill)
                          }}
                          className="px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-[10px] font-mono text-amber-800 rounded border border-amber-200 hover:border-amber-500/40 transition-colors"
                        >
                          {pill}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Sender Phone Number
                      </label>
                      <input
                        type="text"
                        value={simPhone}
                        onChange={(e) => setSimPhone(e.target.value)}
                        placeholder="919441348175"
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Contact Name (Mock)
                      </label>
                      <input
                        type="text"
                        value={simContactName}
                        onChange={(e) => setSimContactName(e.target.value)}
                        placeholder="Ravi Kumar"
                        className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/80">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={simIncludeDrafts}
                        onChange={(e) => setSimIncludeDrafts(e.target.checked)}
                        className="w-3.5 h-3.5 rounded bg-white border-slate-300 text-amber-500 focus:ring-0"
                      />
                      <span className="text-[11px] text-slate-700 font-medium">
                        Simulate Draft Rules (What-If Preview)
                      </span>
                    </label>
                    <span className="text-[9px] text-slate-600 font-mono">
                      {simIncludeDrafts ? 'Drafts Evaluated' : 'Active Only'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRunDryRun()}
                    disabled={simLoading || !simMessage.trim()}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    {simLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Evaluating Against Rules...</span>
                      </>
                    ) : (
                      <>
                        <PlayCircle className="w-4 h-4" />
                        <span>Evaluate Message (Dry-Run)</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Simulator Output / Results (7 cols) */}
                <div className="lg:col-span-7 bg-slate-50/70 p-4 rounded-xl border border-slate-200 min-h-[220px] flex flex-col justify-between">
                  {simError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs flex items-center gap-2 mb-3">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                      <span>{simError}</span>
                    </div>
                  )}

                  {!simResult && !simError && (
                    <div className="my-auto text-center p-8 space-y-2">
                      <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-xs font-semibold text-slate-700">
                        Dry-Run Sandbox Standing By
                      </p>
                      <p className="text-[11px] text-slate-600 max-w-sm mx-auto">
                        Click any quick suggestion or type a keyword phrase above to test deterministic rule evaluation without dispatching any real messages.
                      </p>
                    </div>
                  )}

                  {simResult && (
                    <div className="space-y-3.5 text-xs">
                      {/* Header Status Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-semibold text-slate-600">Match Result:</span>
                          {simResult.evaluation.matchedRuleIds.length > 0 ? (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-bold rounded text-[10px] border border-emerald-200">
                              {simResult.evaluation.matchedRuleIds.length} Rule(s) Matched
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-semibold rounded text-[10px] border border-slate-200">
                              0 Rules Matched
                            </span>
                          )}
                          {simResult.simulateDrafts && (
                            <span className="px-1.5 py-0.5 bg-amber-50 text-amber-800 text-[9px] rounded font-mono border border-amber-200">
                              Draft What-If Mode
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-600 font-mono">
                          {simResult.evaluation.summary.totalRulesEvaluated} evaluated
                        </span>
                      </div>

                      {/* Proposed Actions */}
                      {simResult.evaluation.proposedActions.length === 0 ? (
                        <div className="p-4 bg-slate-100 rounded-xl text-center text-slate-600 text-xs">
                          No proposed actions generated for this message.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                            Proposed Action Plan ({simResult.evaluation.proposedActions.length})
                          </span>
                          {simResult.evaluation.proposedActions.map((act: any, idx: number) => (
                            <div
                              key={idx}
                              className={`p-3 rounded-xl border ${
                                act.isSuppressed
                                  ? 'bg-slate-100 border-slate-200 text-slate-700'
                                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              } space-y-2`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-xs">{act.ruleName}</span>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                                      act.actionType === 'send_message'
                                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                        : 'bg-blue-100 text-blue-800 border border-blue-200'
                                    }`}
                                  >
                                    {formatEnumLabel(act.actionType)}
                                  </span>
                                </div>
                                {act.isSuppressed && (
                                  <span className="text-[9px] bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded border border-amber-200 font-mono">
                                    Suppressed: Single-Reply Policy
                                  </span>
                                )}
                              </div>

                              {/* Rendered Template Output */}
                              {act.renderedValue && (
                                <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 font-mono text-[11px] text-amber-950 whitespace-pre-wrap leading-relaxed">
                                  {act.renderedValue}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Safety Footnote */}
                      <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[10px] text-slate-600">
                        <span>{simResult.notice}</span>
                        <span className="font-mono text-emerald-700 font-semibold">Strictly Isolated</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Toolbar & Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rules by name, keywords, tag, or Telugu response..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {['ALL', 'draft', 'active', 'paused', 'disabled'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st ? 'bg-amber-500 text-slate-900 font-bold' : 'bg-slate-100 text-slate-700 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>
        </div>

        {/* Automations Table */}
        {loading ? (
          <div className="p-16 text-center text-slate-600 text-xs bg-white border border-slate-200/80 rounded-2xl flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading persistent automation rules...</span>
          </div>
        ) : filteredRules.length === 0 ? (
          <div className="p-16 text-center text-slate-600 text-xs bg-white border border-slate-200/80 rounded-2xl space-y-2">
            <p>No automation rules found matching your filter.</p>
            <p className="text-[11px] text-slate-500">
              Click &quot;Import CSV&quot; to safely preview and import the rules dataset in draft status.
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm text-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 font-bold">Rule Name</th>
                    <th className="py-3 px-4 font-bold">Trigger</th>
                    <th className="py-3 px-4 font-bold">Action</th>
                    <th className="py-3 px-4 font-bold">Response / Tag Payload</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-4 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRules.map((rule) => {
                    const isActionTag = rule.actionType === 'add_tag'

                    return (
                      <tr key={rule.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 align-top space-y-1">
                          <div className="font-bold text-slate-900 text-xs">{rule.name}</div>
                          {rule.description && (
                            <div className="text-[10px] text-slate-600 line-clamp-1">{rule.description}</div>
                          )}
                        </td>

                        <td className="py-3 px-4 align-top max-w-xs">
                          <div className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-amber-800 font-semibold line-clamp-2">
                            {rule.triggerValue || `<${rule.triggerType}>`}
                          </div>
                          <span className="text-[9px] text-slate-600 font-medium mt-0.5 block">
                            {formatEnumLabel(rule.triggerType)}
                          </span>
                        </td>

                        <td className="py-3 px-4 align-top">
                          {isActionTag ? (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded font-bold">
                              <Tag className="w-3 h-3" />
                              Add Tag
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                              <MessageSquare className="w-3 h-3" />
                              Send Message
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 align-top max-w-sm text-[11px]">
                          {isActionTag ? (
                            <span className="font-mono font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 text-[10px]">
                              {rule.actionValue}
                            </span>
                          ) : (
                            <p className="line-clamp-2 text-slate-700 font-mono text-[10px]">
                              {rule.actionValue}
                            </p>
                          )}
                        </td>

                        <td className="py-3 px-4 align-top">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              rule.status === 'active'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : rule.status === 'draft'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : rule.status === 'paused'
                                ? 'bg-slate-100 text-slate-700 border-slate-200'
                                : 'bg-rose-50 text-rose-800 border-rose-200'
                            }`}
                          >
                            {formatEnumLabel(rule.status)}
                          </span>
                        </td>

                        <td className="py-3 px-4 align-top text-right space-x-1">
                          <button
                            onClick={() => handleToggleStatus(rule)}
                            title={rule.status === 'active' ? 'Pause Rule' : 'Activate Rule'}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            {rule.status === 'active' ? (
                              <Pause className="w-3.5 h-3.5 text-amber-600" />
                            ) : (
                              <Play className="w-3.5 h-3.5 text-emerald-600" />
                            )}
                          </button>
                          <button
                            onClick={() => handleDeleteRule(rule)}
                            title="Delete Rule"
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CSV Import & Preview Modal */}
        {isImportModalOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-slate-900">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <span>Safe CSV Import &amp; Preview</span>
                </h3>
                <button
                  onClick={() => setIsImportModalOpen(false)}
                  className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {importError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                  <span>{importError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Paste Automation CSV Content *
                </label>
                <textarea
                  rows={6}
                  value={importCsvText}
                  onChange={(e) => setImportCsvText(e.target.value)}
                  placeholder="name,trigger_type,trigger_value,action_type,action_value,is_active,description,template_slug..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 font-mono focus:outline-none focus:border-amber-500 placeholder:text-slate-500"
                />
                <p className="text-[11px] text-slate-600 mt-1">
                  Expected columns: name, trigger_type, trigger_value, action_type, action_value, is_active, description, template_slug.
                </p>
              </div>

              {/* Dry-Run Preview Results */}
              {previewResult && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs text-slate-800">
                  <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Dry-Run Preview Result (Zero Store Mutations)</span>
                  </h4>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="bg-white p-2 rounded-lg border border-slate-200 text-slate-800">
                      <span className="text-[10px] text-slate-600">Total Rows</span>
                      <div className="font-bold text-slate-900 text-sm">{previewResult.totalParsed}</div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200 text-slate-800">
                      <span className="text-[10px] text-emerald-700 font-medium">New Rules</span>
                      <div className="font-bold text-emerald-700 text-sm">{previewResult.createdCount}</div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200 text-slate-800">
                      <span className="text-[10px] text-slate-600">Duplicates (Skip)</span>
                      <div className="font-bold text-slate-700 text-sm">{previewResult.skippedCount}</div>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-slate-200 text-slate-800">
                      <span className="text-[10px] text-rose-700 font-medium">Unsupported</span>
                      <div className="font-bold text-rose-700 text-sm">{previewResult.unsupportedCount}</div>
                    </div>
                  </div>

                  {previewResult.warnings && previewResult.warnings.length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 text-amber-800 p-2.5 rounded-lg text-[11px] space-y-1">
                      <div className="font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>Warnings ({previewResult.warnings.length})</span>
                      </div>
                      <ul className="list-disc pl-4 space-y-0.5">
                        {previewResult.warnings.slice(0, 3).map((w: any, idx: number) => (
                          <li key={idx}>Row {w.row}: {w.message}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={importing || !importCsvText.trim()}
                    onClick={handlePreviewImport}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 border border-slate-200 flex items-center gap-1.5 transition-colors"
                  >
                    {importing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Preview Import</span>
                  </button>

                  <button
                    type="button"
                    disabled={importing || !previewResult || previewResult.createdCount === 0}
                    onClick={handleConfirmImport}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    {importing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm Import ({previewResult?.createdCount || 0} Drafts)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
