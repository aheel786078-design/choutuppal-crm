'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Workflow,
  Plus,
  GitFork,
  Search,
  Upload,
  Download,
  CheckCircle2,
  Clock,
  PauseCircle,
  Trash2,
  Edit3,
  Smartphone,
  Sparkles,
  MessageSquare,
  Image as ImageIcon,
  Send,
  X,
  ListOrdered,
  Loader2,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { AdminHeader } from '@/components/admin/admin-header'
import { FlowImportModal } from '@/components/crm/flow-import-modal'
import { SimpleFlowEditor } from '@/components/flows/simple-flow-editor'
import {
  SMART_FLOW_PRESETS,
  buildFlowFromPreset,
  buildQuickFlowPayload,
  type SmartFlowPreset,
} from '@/lib/flows/presets'
import type { FlowListSection, FlowStatus, WhatsAppFlow } from '@/lib/types'

interface ListingSummary {
  id: string
  title: string
  categoryName: string
}

interface SimMessage {
  sender: 'user' | 'bot'
  text: string
  imageUrl?: string
  buttons?: Array<{ id: string; title: string; payload?: string }>
  listSections?: FlowListSection[]
  timestamp: string
  diagnostics?: {
    matched: boolean
    nodeId?: string | null
    nextNodeTransition?: string | null
    reason?: string | null
  }
}

export default function CRMFlowsPage() {
  const [flows, setFlows] = useState<WhatsAppFlow[]>([])
  const [listings, setListings] = useState<ListingSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | FlowStatus>('ALL')

  // 1-Click Preset & Quick Builder State
  const [creatingPresetId, setCreatingPresetId] = useState<string | null>(null)
  const [showQuickBar, setShowQuickBar] = useState(false)
  const [quickForm, setQuickForm] = useState({
    name: '',
    keywordsText: 'hi, menu',
    messageText: '',
    btn1: '',
    btn2: '',
    btn3: '',
  })
  const [savingQuick, setSavingQuick] = useState(false)

  // Simple Guided Editor Modal State
  const [editorFlow, setEditorFlow] = useState<Partial<WhatsAppFlow> | null>(null)
  const [isEditorExisting, setIsEditorExisting] = useState(false)

  // CSV Import & Live Simulator
  const [isImportModalOpen, setIsImportModalOpen] = useState(false)
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false)
  const [simChat, setSimChat] = useState<SimMessage[]>([])
  const [simInput, setSimInput] = useState('')
  const [simLoading, setSimLoading] = useState(false)
  const [activeSimFlowId, setActiveSimFlowId] = useState<string | undefined>(undefined)

  const fetchFlows = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/crm/flows')
      const data = await res.json()
      if (data.success) {
        if (Array.isArray(data.flows)) setFlows(data.flows)
        if (Array.isArray(data.listings)) setListings(data.listings)
      }
    } catch (err) {
      console.warn('Failed to fetch flows:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFlows()
  }, [])

  // 1-CLICK CREATE FROM PRESET (No complicated modal needed!)
  const handleOneClickPresetCreate = async (preset: SmartFlowPreset) => {
    try {
      setCreatingPresetId(preset.id)
      const payload = buildFlowFromPreset(preset, 'published')
      const res = await fetch('/api/crm/flows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (data.success && data.flow) {
        toast.success(`"${preset.nameTe}" 1-Click me create & publish ho gaya!`)
        await fetchFlows()
      } else {
        toast.error(data.error || 'Could not create preset flow')
      }
    } catch {
      toast.error('Network error creating flow')
    } finally {
      setCreatingPresetId(null)
    }
  }

  // 1-CLICK CUSTOM QUICK FLOW SUBMIT
  const handleQuickCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickForm.name.trim() || !quickForm.messageText.trim()) {
      toast.error('Flow Name aur Reply Message dono bhariye.')
      return
    }
    try {
      setSavingQuick(true)
      const payload = buildQuickFlowPayload({
        name: quickForm.name,
        keywordsText: quickForm.keywordsText || 'hi',
        messageText: quickForm.messageText,
        buttons: [quickForm.btn1, quickForm.btn2, quickForm.btn3],
        status: 'published',
      })
      const res = await fetch('/api/crm/flows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (data.success) {
        toast.success('Quick Flow 1-Click me publish ho gaya!')
        setQuickForm({ name: '', keywordsText: 'hi, menu', messageText: '', btn1: '', btn2: '', btn3: '' })
        setShowQuickBar(false)
        await fetchFlows()
      } else {
        toast.error(data.error || 'Failed to create flow')
      }
    } finally {
      setSavingQuick(false)
    }
  }

  const handleToggleStatus = async (flow: WhatsAppFlow) => {
    const nextStatus: FlowStatus =
      flow.status === 'published' || flow.isActive ? 'paused' : 'published'
    try {
      const res = await fetch('/api/crm/flows', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: flow.id,
          status: nextStatus,
          isActive: nextStatus === 'published',
        }),
      })
      if ((await res.json()).success) {
        setFlows((prev) =>
          prev.map((f) =>
            f.id === flow.id ? { ...f, status: nextStatus, isActive: nextStatus === 'published' } : f
          )
        )
        toast.success(`Flow ${nextStatus === 'published' ? 'Live WhatsApp par active' : 'Paused'} kiya gaya.`)
      }
    } catch {
      toast.error('Failed to update status')
    }
  }

  const handleDeleteFlow = async (flowId: string, name: string) => {
    if (!confirm(`Delete flow "${name}"?`)) return
    const res = await fetch(`/api/crm/flows?id=${encodeURIComponent(flowId)}`, {
      method: 'DELETE',
    })
    const data = await res.json()
    if (data.success) {
      setFlows((prev) => prev.filter((f) => f.id !== flowId))
      toast.success('Flow deleted.')
    } else {
      toast.error(data.error || 'Failed to delete flow')
    }
  }

  const handleOpenSimulator = (flow?: WhatsAppFlow) => {
    const target = flow || flows.find((f) => f.status === 'published') || flows[0]
    setActiveSimFlowId(target?.id)
    setSimChat([
      {
        sender: 'bot',
        text: 'నమస్కారం! లైవ్ వాట్సాప్ బాట్ సిమ్యులేటర్‌కు స్వాగతం. క్రింది బటన్ నొక్కండి లేదా మెసేజ్ టైప్ చేయండి.',
        buttons: target
          ? (target.button_options || []).slice(0, 3).map((b, i) => ({ id: `b_${i}`, title: b, payload: b }))
          : [
              { id: 'b1', title: 'Hi', payload: 'Hi' },
              { id: 'b2', title: 'Menu', payload: 'Menu' },
            ],
        timestamp: 'Just now',
      },
    ])
    setSimInput('')
    setIsSimulatorOpen(true)
  }

  const handleSimSend = async (textToSend?: string, buttonPayload?: string) => {
    const text = textToSend !== undefined ? textToSend : simInput
    if (!text.trim() && !buttonPayload) return

    const userText = text || buttonPayload || ''
    setSimChat((prev) => [...prev, { sender: 'user', text: userText, timestamp: 'Just now' }])
    setSimInput('')
    setSimLoading(true)

    try {
      const lastBot = [...simChat].reverse().find((m) => m.sender === 'bot')
      const res = await fetch('/api/crm/flows/dry-run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageText: text,
          buttonPayload,
          buttonTitle: textToSend,
          activeFlowId: activeSimFlowId,
          activeNodeId: lastBot?.diagnostics?.nodeId || undefined,
          allowDraft: true,
        }),
      })
      const data = await res.json()
      if (data.success && data.matched) {
        if (data.flowId) setActiveSimFlowId(data.flowId)
        setSimChat((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: data.renderedBody || 'Bot replied',
            imageUrl: data.selectedMedia,
            buttons: data.buttons || [],
            listSections: data.listSections || [],
            timestamp: 'Just now',
            diagnostics: {
              matched: true,
              nodeId: data.nodeId,
              nextNodeTransition: data.nextNodeTransition,
              reason: data.reason,
            },
          },
        ])
      } else {
        setSimChat((prev) => [
          ...prev,
          {
            sender: 'bot',
            text: data.reason || 'No flow keyword matched. Try typing "hi" or "menu".',
            timestamp: 'Just now',
          },
        ])
      }
    } finally {
      setSimLoading(false)
    }
  }

  const totalFlows = flows.length
  const publishedCount = flows.filter((f) => f.status === 'published' || f.isActive).length
  const draftCount = flows.filter((f) => f.status === 'draft').length
  const pausedCount = flows.filter((f) => f.status === 'paused').length

  const filteredFlows = flows.filter((f) => {
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'published'
          ? f.status === 'published' || f.isActive
          : f.status === statusFilter

    const q = search.toLowerCase()
    const matchesSearch =
      !q ||
      f.name.toLowerCase().includes(q) ||
      (f.initial_message && f.initial_message.toLowerCase().includes(q)) ||
      (f.trigger_keywords && f.trigger_keywords.some((k) => k.toLowerCase().includes(q))) ||
      (f.triggers && f.triggers.some((t) => t.value.toLowerCase().includes(q)))

    return matchesStatus && matchesSearch
  })

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50">
      <AdminHeader
        title="Easy WhatsApp Flow Builder"
        subtitle="1-Click flow templates, instant quick builder & simple visual editor with live WhatsApp phone preview"
        onRefresh={fetchFlows}
        onAddClick={() => {
          setIsEditorExisting(false)
          setEditorFlow({
            id: `flow_${Date.now()}`,
            name: '',
            status: 'published',
            initial_message: 'నమస్కారం! చౌటుప్పల్ యాప్‌కు స్వాగతం 🙏',
            trigger_keywords: ['hi', 'menu'],
            button_options: ['🏢 వ్యాపారాలు', '🏷️ ఆఫర్లు'],
          })
        }}
        addLabel="New Custom Flow"
      />

      <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto w-full text-slate-900">
        {/* Top Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white border border-slate-200/90 p-5 rounded-3xl shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-200 shrink-0">
              <Workflow className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2 flex-wrap">
                <span>1-Click WhatsApp Flows</span>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-mono font-bold rounded-full">
                  {totalFlows} Flows
                </span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Pick a 1-Click Template below, use the Quick Flow bar, or click Edit on any flow card.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowQuickBar((v) => !v)}
              className="px-3.5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>1-Click Quick Flow</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenSimulator()}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-emerald-400 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Test Bot Simulator</span>
            </button>
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import CSV</span>
            </button>
            <a
              href="/csv/sample_flows.csv"
              download="sample_flows.csv"
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </a>
          </div>
        </div>

        {/* 1-Click Inline Quick Flow Builder */}
        {showQuickBar && (
          <form
            onSubmit={handleQuickCreateSubmit}
            className="bg-white border-2 border-emerald-400 rounded-3xl p-5 shadow-md space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-500" />
                <span>Create &amp; Publish Flow in 1 Click</span>
              </h3>
              <button type="button" onClick={() => setShowQuickBar(false)}>
                <X className="w-4 h-4 text-slate-400 hover:text-slate-700" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  1. Flow Name *
                </label>
                <input
                  type="text"
                  required
                  value={quickForm.name}
                  onChange={(e) => setQuickForm({ ...quickForm, name: e.target.value })}
                  placeholder="e.g. Weekend Biryani Offer Bot"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  2. Trigger Keywords * (comma separated)
                </label>
                <input
                  type="text"
                  required
                  value={quickForm.keywordsText}
                  onChange={(e) => setQuickForm({ ...quickForm, keywordsText: e.target.value })}
                  placeholder="hi, offer, biryani"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                3. WhatsApp Reply Message *
              </label>
              <textarea
                rows={3}
                required
                value={quickForm.messageText}
                onChange={(e) => setQuickForm({ ...quickForm, messageText: e.target.value })}
                placeholder="నమస్కారం! ఈ వారం మా వద్ద 20% డిస్కౌంట్ ఉంది..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                maxLength={20}
                value={quickForm.btn1}
                onChange={(e) => setQuickForm({ ...quickForm, btn1: e.target.value })}
                placeholder="Button 1 (optional, 20 chars)"
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                maxLength={20}
                value={quickForm.btn2}
                onChange={(e) => setQuickForm({ ...quickForm, btn2: e.target.value })}
                placeholder="Button 2 (optional, 20 chars)"
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
              <input
                type="text"
                maxLength={20}
                value={quickForm.btn3}
                onChange={(e) => setQuickForm({ ...quickForm, btn3: e.target.value })}
                placeholder="Button 3 (optional, 20 chars)"
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickBar(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingQuick}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
              >
                {savingQuick && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Create &amp; Publish Live</span>
              </button>
            </div>
          </form>
        )}

        {/* True 1-Click Instant Preset Strip */}
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border border-emerald-200/90 p-4 rounded-3xl shadow-sm space-y-2.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-700" />
              <h3 className="font-black text-xs text-emerald-950">
                ⚡ 1-Click Ready Flow Presets — Click Any Card to Create &amp; Publish Immediately
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {SMART_FLOW_PRESETS.map((preset) => {
              const isBusy = creatingPresetId === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={creatingPresetId !== null}
                  onClick={() => handleOneClickPresetCreate(preset)}
                  className="p-3 bg-white hover:bg-emerald-100/60 rounded-2xl border border-emerald-200 text-left transition hover:shadow-sm flex flex-col justify-between disabled:opacity-60 cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xl p-1 bg-emerald-50 rounded-lg">{preset.icon}</span>
                      <span className="text-[9px] px-1.5 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full">
                        {preset.badge}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 text-xs block truncate">
                      {preset.nameTe}
                    </span>
                    <span className="text-[10px] text-slate-500 block line-clamp-1">
                      {preset.description}
                    </span>
                  </div>
                  <div className="mt-2.5 text-[10px] text-emerald-700 font-black flex items-center gap-1">
                    {isBusy ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" /> Creating...
                      </>
                    ) : (
                      <span>⚡ 1-Click Create</span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] text-slate-500 uppercase font-semibold">Total Flows</div>
              <div className="text-2xl font-black text-slate-900 mt-0.5">{totalFlows}</div>
            </div>
            <Workflow className="w-5 h-5 text-blue-600" />
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] text-emerald-700 uppercase font-semibold">Live WhatsApp</div>
              <div className="text-2xl font-black text-emerald-600 mt-0.5">{publishedCount}</div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] text-amber-700 uppercase font-semibold">Draft</div>
              <div className="text-2xl font-black text-amber-600 mt-0.5">{draftCount}</div>
            </div>
            <Clock className="w-5 h-5 text-amber-600" />
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div>
              <div className="text-[11px] text-slate-500 uppercase font-semibold">Paused</div>
              <div className="text-2xl font-black text-slate-700 mt-0.5">{pausedCount}</div>
            </div>
            <PauseCircle className="w-5 h-5 text-slate-500" />
          </div>
        </div>

        {/* Search & Status Tabs */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search flows by name, keyword, or message..."
              className="w-full bg-white border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 shadow-sm"
            />
          </div>

          <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-2xl shrink-0 shadow-sm overflow-x-auto w-full sm:w-auto">
            {[
              { id: 'ALL', label: 'All', count: totalFlows },
              { id: 'published', label: 'Live', count: publishedCount },
              { id: 'draft', label: 'Draft', count: draftCount },
              { id: 'paused', label: 'Paused', count: pausedCount },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  statusFilter === st.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st.label} ({st.count})
              </button>
            ))}
          </div>
        </div>

        {/* Clean Flow Cards Grid */}
        {loading ? (
          <div className="p-16 text-center text-slate-500 text-xs bg-white border border-slate-200 rounded-3xl shadow-sm">
            Loading WhatsApp flows...
          </div>
        ) : filteredFlows.length === 0 ? (
          <div className="p-14 text-center text-slate-500 text-xs bg-white border border-slate-200 rounded-3xl shadow-sm space-y-3">
            <p className="text-sm font-bold text-slate-700">No flows found.</p>
            <button
              type="button"
              onClick={() => setShowQuickBar(true)}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Create 1-Click Quick Flow
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredFlows.map((flow, idx) => {
              const isLive = flow.status === 'published' || flow.isActive
              const isPaused = flow.status === 'paused'

              return (
                <div
                  key={flow.id || idx}
                  className="bg-white border border-slate-200 hover:border-emerald-300 rounded-3xl p-5 flex flex-col justify-between hover:shadow-md transition shadow-sm space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="min-w-0">
                        <h3 className="font-black text-slate-900 text-sm line-clamp-1">
                          {flow.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {(flow.nodes || []).filter((n) => n.type !== 'start' && n.type !== 'end').length || 1} Reply Step(s)
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(flow)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 transition ${
                          isLive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isPaused
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isLive ? '● Live' : isPaused ? '⏸ Paused' : '✎ Draft'}
                      </button>
                    </div>

                    <div className="bg-[#f0f2f5] p-3 rounded-2xl border border-slate-200/80 space-y-1">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-800 uppercase">
                        <MessageSquare className="w-3 h-3" /> Reply Preview
                      </div>
                      <p className="text-xs text-slate-800 line-clamp-3 bg-white p-2.5 rounded-xl border border-slate-200/80 whitespace-pre-wrap">
                        {flow.initial_message || flow.description || 'Welcome to Choutuppal App!'}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(flow.triggers?.map((t) => t.value) || flow.trigger_keywords || ['hi'])
                        .slice(0, 4)
                        .map((kw, ki) => (
                          <span
                            key={ki}
                            className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-lg font-mono border border-slate-200"
                          >
                            {kw}
                          </span>
                        ))}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[11px]">
                      {(flow.button_options?.length || 0) > 0 ? (
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-lg font-semibold">
                          🔘 {flow.button_options!.length} Buttons
                        </span>
                      ) : flow.nodes?.some((n) => n.config?.listSections?.length) ? (
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-lg font-semibold inline-flex items-center gap-1">
                          <ListOrdered className="w-3 h-3" /> Menu List
                        </span>
                      ) : null}
                      {flow.imageUrl && (
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded-lg font-semibold inline-flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" /> Photo
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditorExisting(true)
                        setEditorFlow(flow)
                      }}
                      className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Simple Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenSimulator(flow)}
                      className="p-2 bg-slate-100 hover:bg-emerald-50 text-slate-700 rounded-xl border border-slate-200"
                      title="Test Simulator"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                    <Link
                      href={`/crm/flows/${flow.id}`}
                      className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl border border-slate-200"
                      title="Visual Canvas"
                    >
                      <GitFork className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteFlow(flow.id, flow.name)}
                      className="p-2 bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl border border-slate-200"
                      title="Delete Flow"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Simple Visual Guided Flow Editor */}
      {editorFlow && (
        <SimpleFlowEditor
          flow={editorFlow}
          isExisting={isEditorExisting}
          listings={listings}
          onClose={() => setEditorFlow(null)}
          onSaved={() => {
            setEditorFlow(null)
            toast.success('WhatsApp Flow saved successfully!')
            fetchFlows()
          }}
        />
      )}

      {/* Live Simulator Modal */}
      {isSimulatorOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[85vh]">
            <div className="bg-[#075E54] text-white px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                <span className="text-xs font-bold">Live Bot Simulator</span>
              </div>
              <button type="button" onClick={() => setIsSimulatorOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-[#ECE5DD] p-3.5 space-y-3">
              {simChat.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`rounded-2xl p-3 text-xs max-w-[85%] shadow-sm whitespace-pre-wrap ${
                      m.sender === 'user' ? 'bg-[#DCF8C6] text-slate-900' : 'bg-white text-slate-800'
                    }`}
                  >
                    {m.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.imageUrl} alt="Bot media" className="w-full h-32 object-cover rounded-xl mb-2" />
                    )}
                    <p>{m.text}</p>
                    {m.buttons && m.buttons.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
                        {m.buttons.map((b, bi) => (
                          <button
                            key={bi}
                            type="button"
                            onClick={() => handleSimSend(b.title, b.payload || b.title)}
                            className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#00A884] font-bold text-xs text-center"
                          >
                            {b.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {simLoading && (
                <div className="text-[11px] text-slate-600 bg-white/80 px-3 py-1.5 rounded-xl inline-block">
                  Bot typing...
                </div>
              )}
            </div>

            <div className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2">
              <input
                type="text"
                value={simInput}
                onChange={(e) => setSimInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !simLoading && handleSimSend()}
                placeholder="Type hi, menu, offers..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
              <button
                type="button"
                disabled={simLoading || !simInput.trim()}
                onClick={() => handleSimSend()}
                className="p-2 bg-emerald-600 text-white rounded-xl"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <FlowImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={(count) => {
          fetchFlows()
          toast.success(`Imported ${count} flows!`)
        }}
      />
    </div>
  )
}
