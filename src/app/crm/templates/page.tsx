'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  FileText,
  Copy,
  Check,
  Trash2,
  Edit,
  Search,
  MessageSquare,
  Plus,
  X,
  Loader2,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import type { CRMTemplate } from '@/lib/types'

export default function CRMTemplatesPage() {
  const [templates, setTemplates] = useState<CRMTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('ALL')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    category: 'FOLLOW_UP' as CRMTemplate['category'],
    language: 'bilingual' as CRMTemplate['language'],
    body: '',
  })

  const fetchTemplates = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/crm/templates')
      const data = await res.json()
      if (data.success) setTemplates(data.templates || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTemplates()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return templates.filter((t) => {
      if (category !== 'ALL' && t.category !== category) return false
      if (q && !`${t.name} ${t.body}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [templates, search, category])

  const handleCopy = async (tpl: CRMTemplate) => {
    try {
      await navigator.clipboard.writeText(tpl.body)
      setCopiedId(tpl.id)
      setTimeout(() => setCopiedId(null), 2000)
      fetch('/api/crm/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'use', id: tpl.id }),
      })
        .then(() => fetchTemplates())
        .catch(() => {})
    } catch {
      // ignore
    }
  }

  const handleOpenCreate = () => {
    setEditingId(null)
    setForm({ name: '', category: 'FOLLOW_UP', language: 'bilingual', body: '' })
    setIsModalOpen(true)
  }

  const handleOpenEdit = (t: CRMTemplate) => {
    setEditingId(t.id)
    setForm({ name: t.name, category: t.category, language: t.language, body: t.body })
    setIsModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.body.trim()) return
    try {
      setSaving(true)
      const res = await fetch('/api/crm/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: editingId ? 'update' : 'create',
          id: editingId || undefined,
          ...form,
        }),
      })
      if ((await res.json()).success) {
        setIsModalOpen(false)
        fetchTemplates()
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this quick reply template?')) return
    const res = await fetch('/api/crm/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id }),
    })
    if ((await res.json()).success) {
      setTemplates((prev) => prev.filter((t) => t.id !== id))
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50">
      <AdminHeader
        title="Quick Reply & WhatsApp Templates Library"
        subtitle="Bilingual Telugu & English canned replies with dynamic {{name}}, {{business}}, {{amount}} variables"
        onAddClick={handleOpenCreate}
        addLabel="New Template"
      />

      <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto w-full">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'WELCOME', 'FOLLOW_UP', 'REAL_ESTATE', 'OFFER', 'PAYMENT', 'SUPPORT'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  category === c
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {c.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-slate-500 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
            <span>Loading templates...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <h3 className="text-sm font-black text-slate-900">{tpl.name}</h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                        {tpl.category}
                      </span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                        {tpl.language}
                      </span>
                    </div>
                  </div>

                  <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 bg-emerald-50/50 border border-emerald-200/70 rounded-xl p-3.5 leading-relaxed">
                    {tpl.body}
                  </pre>

                  {tpl.variables.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="text-slate-500 font-semibold">Variables:</span>
                      {tpl.variables.map((v) => (
                        <span
                          key={v}
                          className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono"
                        >
                          {`{{${v}}}`}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400">Used {tpl.usageCount} times</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(tpl)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      {copiedId === tpl.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === tpl.id ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <Link
                      href="/crm/inbox"
                      className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Inbox
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(tpl)}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(tpl.id)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                {editingId ? 'Edit Template' : 'Create Quick Reply Template'}
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Template Name (e.g. Plot Brochure Follow-up)"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as CRMTemplate['category'] })
                  }
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                >
                  <option value="WELCOME">WELCOME</option>
                  <option value="FOLLOW_UP">FOLLOW UP</option>
                  <option value="REAL_ESTATE">REAL ESTATE</option>
                  <option value="OFFER">OFFER</option>
                  <option value="PAYMENT">PAYMENT</option>
                  <option value="SUPPORT">SUPPORT</option>
                </select>
                <select
                  value={form.language}
                  onChange={(e) =>
                    setForm({ ...form, language: e.target.value as CRMTemplate['language'] })
                  }
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                >
                  <option value="bilingual">Bilingual (TE + EN)</option>
                  <option value="te">Telugu Only</option>
                  <option value="en">English Only</option>
                </select>
              </div>
              <textarea
                rows={5}
                required
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                placeholder="Type WhatsApp message... Use {{name}}, {{business}}, {{amount}} for dynamic variables."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Template</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
