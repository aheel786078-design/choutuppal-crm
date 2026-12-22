'use client'

import React, { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  X,
  Save,
  Loader2,
  Plus,
  Trash2,
  Image as ImageIcon,
  MessageSquare,
  Sparkles,
  Bold,
  Italic,
  ChevronDown,
  ChevronUp,
  GitFork,
  Smartphone,
  ArrowLeft,
  AlertCircle,
  Tag,
} from 'lucide-react'
import { MediaPickerModal } from '@/components/common/media-picker-modal'
import { SMART_FLOW_PRESETS } from '@/lib/flows/presets'
import type {
  FlowButton,
  FlowListRow,
  FlowListSection,
  FlowNode,
  FlowNodeConfig,
  FlowNodeType,
  FlowStatus,
  WhatsAppFlow,
} from '@/lib/types'

interface SimpleFlowEditorProps {
  flow: Partial<WhatsAppFlow>
  isExisting: boolean
  listings: Array<{ id: string; title: string; categoryName: string }>
  onClose: () => void
  onSaved: () => void
}

function renderWhatsAppPreviewText(text: string) {
  const clean = (text || '')
    .replace(/{{contact\.name}}/g, 'రమేష్ గారు')
    .replace(/{{listing\.title}}/g, 'శ్రీ లక్ష్మి నిలయం')
    .replace(/{{town\.name}}/g, 'చౌటుప్పల్')
    .replace(/{{town\.url}}/g, 'https://choutuppal.in')

  const lines = clean.split('\n')
  return lines.map((line, i, arr) => {
    const parts = line.split(/(\*[^\*]+\*)/g)
    return (
      <React.Fragment key={i}>
        {parts.map((part, pi) =>
          part.startsWith('*') && part.endsWith('*') && part.length > 2 ? (
            <strong key={pi} className="font-bold text-slate-900">
              {part.slice(1, -1)}
            </strong>
          ) : (
            part
          )
        )}
        {i < arr.length - 1 && <br />}
      </React.Fragment>
    )
  })
}

function buildInitialNodes(flow: Partial<WhatsAppFlow>): FlowNode[] {
  let nodes: FlowNode[] = Array.isArray(flow.nodes)
    ? flow.nodes.map((n) => ({
        ...n,
        config: {
          ...n.config,
          buttons: n.config?.buttons ? [...n.config.buttons] : [],
          listSections: n.config?.listSections
            ? n.config.listSections.map((s) => ({ ...s, rows: [...(s.rows || [])] }))
            : [],
          listButtonText: n.config?.listButtonText || 'మెనూ చూడండి',
        },
      }))
    : []

  const existingEntryId =
    (flow.entryNodeId && flow.entryNodeId !== 'start' ? flow.entryNodeId : undefined) ||
    nodes.find((n) => n.type !== 'start' && n.type !== 'end')?.id ||
    'entry_message'

  if (!nodes.some((n) => n.id === existingEntryId && n.type !== 'start')) {
    nodes.push({
      id: existingEntryId,
      type: flow.button_options?.length ? 'send_buttons' : 'send_message',
      name: 'Step 1: Welcome Message',
      config: {
        text: flow.initial_message || 'నమస్కారం! చౌటుప్పల్ యాప్‌కు స్వాగతం 🙏',
        mediaUrl: flow.imageUrl || flow.mediaUrl || '',
        mediaType:
          flow.mediaType === 'video' || flow.mediaType === 'document' ? flow.mediaType : 'image',
        footerText: 'చౌటుప్పల్ యాప్ 24/7 బాట్',
        buttons: (flow.button_options || []).slice(0, 3).map((b, i) => ({
          id: `btn_${i + 1}`,
          title: b,
          action: 'BUTTON_REPLY',
          nextNodeId: 'end_terminal',
        })),
        listSections: [],
        listButtonText: 'మెనూ చూడండి',
      },
      positionX: 100,
      positionY: 220,
    })
  }

  if (!nodes.some((n) => n.id === 'start')) {
    nodes.unshift({
      id: 'start',
      type: 'start',
      name: 'Start',
      config: { nextNodeId: existingEntryId, next_node_key: existingEntryId },
      positionX: 100,
      positionY: 80,
    })
  }

  if (!nodes.some((n) => n.id === 'end_terminal' || n.type === 'end')) {
    nodes.push({
      id: 'end_terminal',
      type: 'end',
      name: 'End',
      config: {},
      positionX: 100,
      positionY: 500,
    })
  }

  return nodes
}

export function SimpleFlowEditor({
  flow,
  isExisting,
  listings,
  onClose,
  onSaved,
}: SimpleFlowEditorProps) {
  const [name, setName] = useState(flow.name || '')
  const [status, setStatus] = useState<FlowStatus>(flow.status || 'published')
  const [keywordsText, setKeywordsText] = useState(
    flow.triggers?.map((t) => t.value).join(', ') ||
      flow.trigger_keywords?.join(', ') ||
      flow.triggerKeyword ||
      'hi, hello, menu'
  )

  const [nodes, setNodes] = useState<FlowNode[]>(() => buildInitialNodes(flow))
  const entryStepId = useMemo(
    () =>
      (flow.entryNodeId && flow.entryNodeId !== 'start' ? flow.entryNodeId : undefined) ||
      nodes.find((n) => n.type !== 'start' && n.type !== 'end')?.id ||
      'entry_message',
    [flow.entryNodeId, nodes]
  )

  const [activeStepId, setActiveStepId] = useState<string>(entryStepId)
  const [previewStepId, setPreviewStepId] = useState<string>(entryStepId)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const textRef = useRef<HTMLTextAreaElement | null>(null)

  const messageSteps = useMemo(
    () => nodes.filter((n) => n.type !== 'start' && n.type !== 'end'),
    [nodes]
  )

  const activeNode =
    messageSteps.find((n) => n.id === activeStepId) || messageSteps[0]
  const previewNode =
    messageSteps.find((n) => n.id === previewStepId) || activeNode

  const updateActiveConfig = (patch: Partial<FlowNodeConfig>, newStepName?: string) => {
    if (!activeNode) return
    setNodes((prev) =>
      prev.map((n) =>
        n.id === activeNode.id
          ? {
              ...n,
              name: newStepName !== undefined ? newStepName : n.name,
              config: { ...n.config, ...patch },
            }
          : n
      )
    )
  }

  const addReplyStep = (stepTitle?: string): string => {
    const num = messageSteps.length + 1
    const newId = `step_${Date.now()}_${num}`
    const newNode: FlowNode = {
      id: newId,
      type: 'send_message',
      name: stepTitle || `Step ${num}: Follow-up Reply`,
      config: {
        text: `ధన్యవాదాలు! మరింత సమాచారం కోసం:\n🌐 https://choutuppal.in`,
        footerText: 'చౌటుప్పల్ యాప్ 24/7 బాట్',
        buttons: [],
        listSections: [],
      },
      positionX: 120 + num * 180,
      positionY: 360,
    }
    setNodes((prev) => [...prev, newNode])
    setActiveStepId(newId)
    setPreviewStepId(newId)
    return newId
  }

  const removeStep = (id: string) => {
    if (id === entryStepId) return
    setNodes((prev) =>
      prev
        .filter((n) => n.id !== id)
        .map((n) => ({
          ...n,
          config: {
            ...n.config,
            buttons: (n.config?.buttons || []).map((b) =>
              b.nextNodeId === id ? { ...b, nextNodeId: 'end_terminal' } : b
            ),
          },
        }))
    )
    setActiveStepId(entryStepId)
    setPreviewStepId(entryStepId)
  }

  const replyMode: 'buttons' | 'list' | 'none' =
    (activeNode?.config?.buttons?.length || 0) > 0
      ? 'buttons'
      : (activeNode?.config?.listSections?.length || 0) > 0
        ? 'list'
        : 'none'

  const setReplyMode = (mode: 'buttons' | 'list' | 'none') => {
    if (!activeNode) return
    if (mode === 'buttons') {
      const existing = activeNode.config?.buttons || []
      updateActiveConfig({
        buttons:
          existing.length > 0
            ? existing
            : [
                { id: `btn_${Date.now()}_1`, title: 'సేవలు చూడండి', action: 'BUTTON_REPLY', nextNodeId: 'end_terminal' },
                { id: `btn_${Date.now()}_2`, title: 'సంప్రదించండి', action: 'BUTTON_REPLY', nextNodeId: 'end_terminal' },
              ],
        listSections: [],
      })
    } else if (mode === 'list') {
      const existingList = activeNode.config?.listSections || []
      updateActiveConfig({
        listSections:
          existingList.length > 0
            ? existingList
            : [
                {
                  title: 'ప్రధాన సేవలు',
                  rows: [
                    { id: `row_${Date.now()}_1`, title: 'రియల్ ఎస్టేట్', description: 'ప్లాట్లు & భూములు', nextNodeId: 'end_terminal' },
                    { id: `row_${Date.now()}_2`, title: 'వ్యాపారాలు', description: 'స్థానిక షాపులు', nextNodeId: 'end_terminal' },
                  ],
                },
              ],
        listButtonText: activeNode.config?.listButtonText || 'మెనూ చూడండి',
        buttons: [],
      })
    } else {
      updateActiveConfig({ buttons: [], listSections: [] })
    }
  }

  const insertFormat = (prefix: string, suffix = '') => {
    const cur = activeNode?.config?.text || ''
    const el = textRef.current
    if (!el) {
      updateActiveConfig({ text: `${cur}${prefix}${suffix}` })
      return
    }
    const start = el.selectionStart || 0
    const end = el.selectionEnd || 0
    const sel = cur.slice(start, end)
    const next = cur.slice(0, start) + (sel ? `${prefix}${sel}${suffix}` : `${prefix}${suffix}`) + cur.slice(end)
    updateActiveConfig({ text: next })
    setTimeout(() => {
      el.focus()
    }, 10)
  }

  const updateButton = (idx: number, patch: Partial<FlowButton>) => {
    const list = [...(activeNode?.config?.buttons || [])]
    if (!list[idx]) return
    list[idx] = { ...list[idx], ...patch }
    updateActiveConfig({ buttons: list })
  }

  const addButton = () => {
    const list = activeNode?.config?.buttons || []
    if (list.length >= 3) return
    updateActiveConfig({
      buttons: [
        ...list,
        {
          id: `btn_${Date.now()}_${list.length + 1}`,
          title: `Option ${list.length + 1}`,
          action: 'BUTTON_REPLY',
          nextNodeId: 'end_terminal',
        },
      ],
    })
  }

  const handleSave = async () => {
    setError(null)
    if (!name.trim()) {
      setError('Flow Name is required.')
      return
    }
    const keywords = keywordsText
      .split(/[,;]/)
      .map((k) => k.trim())
      .filter(Boolean)

    if (keywords.length === 0) {
      setError('Please enter at least 1 trigger keyword (e.g. hi, menu).')
      return
    }

    // Validate 20-char button limit
    for (const st of messageSteps) {
      for (const b of st.config?.buttons || []) {
        if (b.title.trim().length > 20) {
          setError(`Button "${b.title}" exceeds WhatsApp 20-character limit.`)
          return
        }
      }
    }

    try {
      setSaving(true)
      const finalNodes: FlowNode[] = nodes.map((n) => {
        if (n.type === 'start') {
          return { ...n, config: { ...n.config, nextNodeId: entryStepId, next_node_key: entryStepId } }
        }
        if (n.type === 'end') return n

        const cfg = { ...n.config }
        if (cfg.buttons?.length) {
          cfg.buttons = cfg.buttons
            .filter((b) => b.title.trim())
            .slice(0, 3)
            .map((b, idx) => ({
              id: b.id || `btn_${idx + 1}`,
              title: b.title.trim().slice(0, 20),
              action: 'BUTTON_REPLY',
              payload: b.title.trim().slice(0, 20),
              nextNodeId: b.nextNodeId || 'end_terminal',
            }))
        } else {
          delete cfg.buttons
        }

        if (cfg.listSections?.length) {
          cfg.listSections = cfg.listSections
            .map((sec) => ({
              title: sec.title.trim().slice(0, 24) || 'Menu',
              rows: (sec.rows || [])
                .filter((r) => r.title.trim())
                .map((r, ri) => ({
                  id: r.id || `row_${ri + 1}`,
                  title: r.title.trim().slice(0, 24),
                  description: r.description?.trim().slice(0, 72) || undefined,
                  nextNodeId: r.nextNodeId || 'end_terminal',
                })),
            }))
            .filter((s) => s.rows.length > 0)
        } else {
          delete cfg.listSections
        }

        const nodeType: FlowNodeType = cfg.buttons?.length
          ? 'send_buttons'
          : cfg.listSections?.length
            ? 'send_list'
            : cfg.listingId
              ? 'send_listing'
              : cfg.mediaUrl
                ? 'send_media'
                : 'send_message'

        return { ...n, type: nodeType, config: cfg }
      })

      const entryNode = finalNodes.find((n) => n.id === entryStepId) || messageSteps[0]
      const initial_message = entryNode?.config?.text || flow.initial_message || ''
      const button_options = (entryNode?.config?.buttons || []).map((b) => b.title)
      const imageUrl = entryNode?.config?.mediaUrl || ''

      const payload = {
        ...flow,
        id: flow.id || `flow_${Date.now()}`,
        name: name.trim(),
        status,
        isActive: status === 'published',
        initial_message,
        button_options,
        imageUrl,
        mediaUrl: imageUrl,
        triggers: keywords.map((kw) => ({
          type: 'keyword' as const,
          value: kw,
          territoryId: flow.territoryId || 'territory_choutuppal',
        })),
        trigger_keywords: keywords,
        nodes: finalNodes,
        entryNodeId: entryStepId,
        territoryId: flow.territoryId || 'territory_choutuppal',
      }

      const res = await fetch('/api/crm/flows', {
        method: isExisting ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (data.success) {
        onSaved()
      } else {
        setError(data.error || 'Could not save flow')
      }
    } catch (err: any) {
      setError(err.message || 'Network error saving flow')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="bg-slate-50 border border-slate-200 rounded-3xl w-full max-w-6xl max-h-[95vh] flex flex-col shadow-2xl overflow-hidden text-slate-900">
        {/* Clean Top Editor Header */}
        <div className="bg-white px-4 sm:px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
              title="Back to Flows"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Flow Name (e.g. Welcome Bot)..."
              className="flex-1 min-w-[160px] text-sm sm:text-base font-black text-slate-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as FlowStatus)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold border ${
                status === 'published'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : status === 'draft'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <option value="published">● Live on WhatsApp</option>
              <option value="draft">✎ Draft (Test Only)</option>
              <option value="paused">⏸ Paused</option>
            </select>

            <button
              type="button"
              onClick={() => setShowTemplates((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Templates</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Flow'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Optional Quick Preset Picker Bar */}
        {showTemplates && (
          <div className="bg-amber-50/80 border-b border-amber-200 px-4 sm:px-6 py-3 flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11px] font-black text-amber-900 mr-1">Load Preset into Current Step:</span>
            {SMART_FLOW_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  updateActiveConfig(
                    {
                      text: p.text,
                      mediaUrl: p.mediaUrl || '',
                      footerText: p.footerText,
                      buttons: p.buttons ? [...p.buttons] : [],
                      listSections: p.listSections ? JSON.parse(JSON.stringify(p.listSections)) : [],
                      listButtonText: p.listButtonText,
                    },
                    p.stepName
                  )
                  setShowTemplates(false)
                }}
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1"
              >
                <span>{p.icon}</span>
                <span>{p.nameTe}</span>
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mx-4 sm:mx-6 mt-3 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-2 rounded-xl text-xs flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Main 2-Column Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: Simple Guided Cards */}
            <div className="lg:col-span-7 space-y-4">
              {/* Card 1: When Customer Sends (Keywords) */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-600" />
                    <span>1. When Customer Messages These Words (Trigger Keywords)</span>
                  </h4>
                </div>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="hi, hello, menu, నమస్కారం"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-500"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-500">Quick add:</span>
                  {['hi', 'menu', 'నమస్కారం', 'services', 'offers', 'plots'].map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => {
                        const existing = keywordsText.split(',').map((s) => s.trim()).filter(Boolean)
                        if (!existing.some((e) => e.toLowerCase() === kw.toLowerCase())) {
                          setKeywordsText([...existing, kw].join(', '))
                        }
                      }}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 font-semibold"
                    >
                      + {kw}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step Switcher Strip */}
              <div className="flex flex-wrap items-center gap-2">
                {messageSteps.map((st, idx) => {
                  const selected = st.id === activeNode?.id
                  return (
                    <div
                      key={st.id}
                      className={`inline-flex items-center rounded-xl border text-xs transition ${
                        selected
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStepId(st.id)
                          setPreviewStepId(st.id)
                        }}
                        className="px-3 py-1.5 font-bold inline-flex items-center gap-1.5"
                      >
                        <span>{idx + 1}.</span>
                        <span>{st.name || `Step ${idx + 1}`}</span>
                      </button>
                      {st.id !== entryStepId && (
                        <button
                          type="button"
                          onClick={() => removeStep(st.id)}
                          className="pr-2 opacity-75 hover:opacity-100"
                          title="Delete step"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )
                })}
                <button
                  type="button"
                  onClick={() => addReplyStep()}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Reply Step
                </button>
              </div>

              {/* Card 2: WhatsApp Reply Message & Photo */}
              {activeNode && (
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      <span>2. Bot Reply Message &amp; Photo</span>
                    </h4>
                    <input
                      type="text"
                      value={activeNode.name || ''}
                      onChange={(e) => updateActiveConfig({}, e.target.value)}
                      placeholder="Step label"
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-700 w-44"
                    />
                  </div>

                  {/* Easy Formatting Strip */}
                  <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => insertFormat('*', '*')}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-100"
                    >
                      <Bold className="w-3 h-3" /> Bold
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormat('_', '_')}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-slate-100"
                    >
                      <Italic className="w-3 h-3" /> Italic
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormat('{{contact.name}}')}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50"
                    >
                      + Customer Name
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormat('https://choutuppal.in')}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
                    >
                      + App Link
                    </button>
                  </div>

                  <textarea
                    ref={textRef}
                    rows={5}
                    value={activeNode.config?.text || ''}
                    onChange={(e) => updateActiveConfig({ text: e.target.value })}
                    placeholder="Type what WhatsApp bot replies..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-emerald-500"
                  />

                  {/* Photo Banner Input */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <ImageIcon className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={activeNode.config?.mediaUrl || ''}
                        onChange={(e) => updateActiveConfig({ mediaUrl: e.target.value, mediaType: 'image' })}
                        placeholder="Optional Photo Banner URL (https://...)"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs font-mono text-slate-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsMediaPickerOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold"
                    >
                      Pick / Upload Photo
                    </button>
                  </div>
                </div>
              )}

              {/* Card 3: Quick Buttons / Menu List */}
              {activeNode && (
                <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-black text-slate-900">
                      3. Interactive Buttons or Menu
                    </h4>
                    <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-bold">
                      {(
                        [
                          ['buttons', 'Quick Buttons (Max 3)'],
                          ['list', 'Menu List'],
                          ['none', 'Text Only'],
                        ] as const
                      ).map(([m, label]) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setReplyMode(m)}
                          className={`px-2.5 py-1 rounded-lg transition ${
                            replyMode === m ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {replyMode === 'buttons' && (
                    <div className="space-y-2.5">
                      {(activeNode.config?.buttons || []).map((btn, bi) => (
                        <div
                          key={btn.id || bi}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-500 w-16 shrink-0">
                              Button {bi + 1}
                            </span>
                            <input
                              type="text"
                              maxLength={20}
                              value={btn.title}
                              onChange={(e) => updateButton(bi, { title: e.target.value })}
                              placeholder="Max 20 chars"
                              className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900"
                            />
                            <span className="text-[10px] font-mono text-slate-400">
                              {btn.title.length}/20
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const remaining = (activeNode.config?.buttons || []).filter(
                                  (_, idx) => idx !== bi
                                )
                                updateActiveConfig({ buttons: remaining })
                              }}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-[72px]">
                            <span className="text-[11px] text-slate-600 font-semibold">
                              When clicked, send:
                            </span>
                            <select
                              value={btn.nextNodeId || 'end_terminal'}
                              onChange={(e) => updateButton(bi, { nextNodeId: e.target.value })}
                              className="flex-1 min-w-[160px] bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800"
                            >
                              <option value="end_terminal">End Conversation</option>
                              {messageSteps
                                .filter((ms) => ms.id !== activeNode.id)
                                .map((ms) => (
                                  <option key={ms.id} value={ms.id}>
                                    {ms.name || ms.id}
                                  </option>
                                ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const createdId = addReplyStep(`Reply: ${btn.title || `Button ${bi + 1}`}`)
                                setNodes((prev) =>
                                  prev.map((n) =>
                                    n.id === activeNode.id
                                      ? {
                                          ...n,
                                          config: {
                                            ...n.config,
                                            buttons: (n.config?.buttons || []).map((b, i) =>
                                              i === bi ? { ...b, nextNodeId: createdId } : b
                                            ),
                                          },
                                        }
                                      : n
                                  )
                                )
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold"
                            >
                              + New Reply Step
                            </button>
                          </div>
                        </div>
                      ))}

                      {(activeNode.config?.buttons || []).length < 3 && (
                        <button
                          type="button"
                          onClick={addButton}
                          className="w-full py-2 rounded-xl border border-dashed border-emerald-300 text-emerald-700 hover:bg-emerald-50 text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Quick Button
                        </button>
                      )}
                    </div>
                  )}

                  {replyMode === 'list' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Menu Drawer Button Text (e.g. మెనూ చూడండి)
                        </label>
                        <input
                          type="text"
                          maxLength={20}
                          value={activeNode.config?.listButtonText || 'మెనూ చూడండి'}
                          onChange={(e) => updateActiveConfig({ listButtonText: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900"
                        />
                      </div>

                      {(activeNode.config?.listSections || []).map((sec, si) => (
                        <div key={si} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                          <input
                            type="text"
                            maxLength={24}
                            value={sec.title}
                            onChange={(e) => {
                              const next = [...(activeNode.config?.listSections || [])]
                              next[si] = { ...next[si], title: e.target.value }
                              updateActiveConfig({ listSections: next })
                            }}
                            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900"
                          />
                          {sec.rows.map((row: FlowListRow, ri: number) => (
                            <div key={row.id || ri} className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                maxLength={24}
                                value={row.title}
                                onChange={(e) => {
                                  const next: FlowListSection[] = JSON.parse(
                                    JSON.stringify(activeNode.config?.listSections || [])
                                  )
                                  next[si].rows[ri].title = e.target.value
                                  updateActiveConfig({ listSections: next })
                                }}
                                placeholder="Row option"
                                className="flex-1 min-w-[140px] bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-900"
                              />
                              <select
                                value={row.nextNodeId || 'end_terminal'}
                                onChange={(e) => {
                                  const next: FlowListSection[] = JSON.parse(
                                    JSON.stringify(activeNode.config?.listSections || [])
                                  )
                                  next[si].rows[ri].nextNodeId = e.target.value
                                  updateActiveConfig({ listSections: next })
                                }}
                                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[11px]"
                              >
                                <option value="end_terminal">End Flow</option>
                                {messageSteps
                                  .filter((ms) => ms.id !== activeNode.id)
                                  .map((ms) => (
                                    <option key={ms.id} value={ms.id}>
                                      {ms.name || ms.id}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}

                  {replyMode === 'none' && (
                    <p className="text-xs text-slate-500">
                      This step sends a plain WhatsApp message (no buttons). Switch tabs above anytime to add buttons or menu rows.
                    </p>
                  )}
                </div>
              )}

              {/* Collapsible Advanced Options */}
              {activeNode && (
                <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((v) => !v)}
                    className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    <span>Advanced Options (Footer, Directory Listing Binding &amp; Visual Canvas)</span>
                    {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {showAdvanced && (
                    <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3 text-xs">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          WhatsApp Footer Text
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={activeNode.config?.footerText || ''}
                          onChange={(e) => updateActiveConfig({ footerText: e.target.value })}
                          placeholder="చౌటుప్పల్ యాప్ 24/7 బాట్"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900"
                        />
                      </div>

                      {listings.length > 0 && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Attach Featured Business Listing Card (Optional)
                          </label>
                          <select
                            value={activeNode.config?.listingId || ''}
                            onChange={(e) => updateActiveConfig({ listingId: e.target.value || undefined })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900"
                          >
                            <option value="">-- None --</option>
                            {listings.slice(0, 80).map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.title} ({l.categoryName})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {isExisting && flow.id && (
                        <div className="pt-1 flex justify-end">
                          <Link
                            href={`/crm/flows/${flow.id}`}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <GitFork className="w-3.5 h-3.5" /> Open Full Visual Node Canvas
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Live Interactive WhatsApp Phone Preview */}
            <div className="lg:col-span-5 lg:sticky lg:top-4">
              <div className="bg-slate-900 rounded-[2rem] p-3 shadow-xl border-4 border-slate-800 max-w-sm mx-auto">
                {/* WhatsApp Top Bar */}
                <div className="bg-[#075E54] text-white px-4 py-3 rounded-t-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center">
                      CA
                    </div>
                    <div>
                      <p className="text-xs font-bold leading-tight">చౌటుప్పల్ యాప్</p>
                      <p className="text-[10px] text-emerald-200">Official Business • Online</p>
                    </div>
                  </div>
                  <Smartphone className="w-4 h-4 opacity-75" />
                </div>

                {/* WhatsApp Chat Wallpaper Area */}
                <div className="bg-[#ECE5DD] p-3.5 min-h-[360px] max-h-[500px] overflow-y-auto rounded-b-2xl space-y-3">
                  {/* Customer Trigger Bubble */}
                  <div className="flex justify-end">
                    <div className="bg-[#DCF8C6] text-slate-900 px-3 py-1.5 rounded-2xl rounded-tr-sm text-xs shadow-sm max-w-[80%]">
                      {keywordsText.split(',')[0]?.trim() || 'Hi'}
                    </div>
                  </div>

                  {previewNode && (
                    <div className="space-y-1.5 max-w-[92%]">
                      {previewNode.id !== entryStepId && (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewStepId(entryStepId)
                            setActiveStepId(entryStepId)
                          }}
                          className="text-[10px] font-bold text-blue-700 hover:underline mb-1"
                        >
                          &larr; Reset preview to Step 1
                        </button>
                      )}

                      <div className="bg-white rounded-2xl rounded-tl-sm overflow-hidden shadow-sm border border-slate-200/70">
                        {previewNode.config?.mediaUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={previewNode.config.mediaUrl}
                            alt="Flow header"
                            className="w-full h-36 object-cover bg-slate-100"
                          />
                        )}
                        <div className="p-3 space-y-1.5">
                          <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                            {renderWhatsAppPreviewText(previewNode.config?.text || '')}
                          </div>
                          {previewNode.config?.footerText && (
                            <p className="text-[10px] text-slate-400 pt-1">
                              {previewNode.config.footerText}
                            </p>
                          )}
                        </div>

                        {/* Interactive Clickable Buttons Preview */}
                        {(previewNode.config?.buttons || []).length > 0 && (
                          <div className="border-t border-slate-100 divide-y divide-slate-100">
                            {(previewNode.config?.buttons || []).map((b, bi) => (
                              <button
                                key={b.id || bi}
                                type="button"
                                onClick={() => {
                                  if (b.nextNodeId && messageSteps.some((ms) => ms.id === b.nextNodeId)) {
                                    setPreviewStepId(b.nextNodeId)
                                    setActiveStepId(b.nextNodeId)
                                  }
                                }}
                                className="w-full py-2 px-3 text-center text-xs font-bold text-[#00A884] hover:bg-slate-50 transition"
                              >
                                ↩ {b.title || `Button ${bi + 1}`}
                              </button>
                            ))}
                          </div>
                        )}

                        {(previewNode.config?.listSections || []).length > 0 && (
                          <div className="border-t border-slate-100 py-2 px-3 text-center text-xs font-bold text-[#00A884]">
                            ☰ {previewNode.config?.listButtonText || 'మెనూ చూడండి'}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <MediaPickerModal
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(url) => updateActiveConfig({ mediaUrl: url, mediaType: 'image' })}
        currentValue={activeNode?.config?.mediaUrl || ''}
        title="Pick Flow Image Banner"
        source="flow"
      />
    </div>
  )
}
