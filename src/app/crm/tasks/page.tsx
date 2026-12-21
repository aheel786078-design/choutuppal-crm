'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  CheckSquare,
  Phone,
  MessageSquare,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Loader2,
  X,
  Plus,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import type { CRMTask } from '@/lib/types'

interface ContactStub {
  id: string
  name: string
  phone: string
}

const TYPE_LABELS: Record<CRMTask['type'], string> = {
  CALL: 'Phone Call',
  WHATSAPP: 'WhatsApp Follow-up',
  MEETING: 'Meeting',
  SITE_VISIT: 'Site Visit',
  FOLLOW_UP: 'General Follow-up',
}

export default function CRMTasksPage() {
  const [tasks, setTasks] = useState<CRMTask[]>([])
  const [contacts, setContacts] = useState<ContactStub[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'pending' | 'overdue' | 'completed'>('pending')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'FOLLOW_UP' as CRMTask['type'],
    priority: 'MEDIUM' as CRMTask['priority'],
    dueAt: new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16),
    contactName: '',
    contactPhone: '',
    assignedTo: 'Sales Team',
  })

  const fetchTasks = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/crm/tasks')
      const data = await res.json()
      if (data.success) {
        setTasks(data.tasks || [])
        setContacts(data.contacts || [])
      } else {
        setError(data.error || 'Failed to load follow-up tasks')
      }
    } catch (err: any) {
      setError(err.message || 'Network error loading tasks')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [])

  const stats = useMemo(() => {
    const now = Date.now()
    const pending = tasks.filter((t) => t.status === 'PENDING')
    const overdue = pending.filter((t) => new Date(t.dueAt).getTime() < now)
    const completed = tasks.filter((t) => t.status === 'COMPLETED')
    return {
      all: tasks.length,
      pending: pending.length,
      overdue: overdue.length,
      completed: completed.length,
    }
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const now = Date.now()
    return tasks.filter((t) => {
      if (filter === 'pending') return t.status === 'PENDING'
      if (filter === 'completed') return t.status === 'COMPLETED'
      if (filter === 'overdue') return t.status === 'PENDING' && new Date(t.dueAt).getTime() < now
      return true
    })
  }, [tasks, filter])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    try {
      setSaving(true)
      const res = await fetch('/api/crm/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          ...form,
          dueAt: new Date(form.dueAt).toISOString(),
        }),
      })
      const data = await res.json()
      if (data.success) {
        setIsModalOpen(false)
        setForm({
          title: '',
          description: '',
          type: 'FOLLOW_UP',
          priority: 'MEDIUM',
          dueAt: new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16),
          contactName: '',
          contactPhone: '',
          assignedTo: 'Sales Team',
        })
        fetchTasks()
      } else {
        setError(data.error || 'Failed to create task')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (task: CRMTask) => {
    let outcomeNotes: string | undefined
    if (task.status === 'PENDING') {
      const note = window.prompt('Call / Follow-up outcome note (optional):', '')
      if (note === null) return
      outcomeNotes = note
    }
    const res = await fetch('/api/crm/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle', id: task.id, outcomeNotes }),
    })
    const data = await res.json()
    if (data.success) fetchTasks()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this follow-up task?')) return
    const res = await fetch('/api/crm/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', id }),
    })
    if ((await res.json()).success) {
      setTasks((prev) => prev.filter((t) => t.id !== id))
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50">
      <AdminHeader
        title="Follow-up Tasks, Call Logs & Reminders"
        subtitle="Schedule lead callbacks, site visits, WhatsApp reminders and log call outcomes"
        onRefresh={fetchTasks}
        onAddClick={() => setIsModalOpen(true)}
        addLabel="New Task"
      />

      <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto w-full">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Pending Follow-ups</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.pending}</p>
          </div>
          <div className="bg-white border border-rose-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-rose-600 uppercase">Overdue Alerts</p>
            <p className="text-2xl font-black text-rose-700 mt-1">{stats.overdue}</p>
          </div>
          <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-emerald-700 uppercase">Completed Tasks</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{stats.completed}</p>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Total Activity</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.all}</p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['pending', `Pending (${stats.pending})`],
                ['overdue', `Overdue (${stats.overdue})`],
                ['completed', `Completed (${stats.completed})`],
                ['all', `All (${stats.all})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  filter === k
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Reminder
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-2.5 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Task List */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 flex items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
              <span>Loading CRM tasks...</span>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500 space-y-2">
              <CheckSquare className="w-8 h-8 mx-auto text-emerald-500 opacity-70" />
              <p>No tasks in this view.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTasks.map((t) => {
                const isOverdue = t.status === 'PENDING' && new Date(t.dueAt).getTime() < Date.now()
                const cleanPhone = (t.contactPhone || '').replace(/\D/g, '').slice(-10)

                return (
                  <div
                    key={t.id}
                    className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      t.status === 'COMPLETED' ? 'bg-slate-50/70 opacity-80' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggle(t)}
                        className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                          t.status === 'COMPLETED'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300 hover:border-emerald-500 text-transparent hover:text-emerald-500'
                        }`}
                        title={t.status === 'COMPLETED' ? 'Reopen task' : 'Mark complete & log outcome'}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                              t.priority === 'HIGH'
                                ? 'bg-rose-100 text-rose-800'
                                : t.priority === 'MEDIUM'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {t.priority}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                            {TYPE_LABELS[t.type]}
                          </span>
                          {isOverdue && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-600 text-white">
                              Overdue
                            </span>
                          )}
                        </div>

                        <h4
                          className={`text-sm font-bold text-slate-900 ${
                            t.status === 'COMPLETED' ? 'line-through text-slate-500' : ''
                          }`}
                        >
                          {t.title}
                        </h4>

                        {t.description && (
                          <p className="text-xs text-slate-600">{t.description}</p>
                        )}
                        {t.outcomeNotes && (
                          <p className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg inline-block">
                            Call Log: {t.outcomeNotes}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-500" />
                            Due: {new Date(t.dueAt).toLocaleString('en-IN')}
                          </span>
                          {t.contactName && (
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                              <MapPin className="w-3 h-3 text-blue-500" />
                              {t.contactName} {cleanPhone ? `(${cleanPhone})` : ''}
                            </span>
                          )}
                          {t.assignedTo && <span>Assigned: {t.assignedTo}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {cleanPhone && (
                        <>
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
                            className="px-2.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" /> New Follow-up Task
              </h3>
              <button type="button" onClick={() => setIsModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400 hover:text-slate-800" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Call Suresh about NH-65 Plot site visit"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Activity Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as CRMTask['type'] })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="CALL">Phone Call</option>
                    <option value="WHATSAPP">WhatsApp Follow-up</option>
                    <option value="SITE_VISIT">Site Visit</option>
                    <option value="MEETING">Meeting</option>
                    <option value="FOLLOW_UP">General Follow-up</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value as CRMTask['priority'] })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>

              {contacts.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pick Existing CRM Contact (optional)
                  </label>
                  <select
                    onChange={(e) => {
                      const c = contacts.find((x) => x.id === e.target.value)
                      if (c) {
                        setForm({ ...form, contactName: c.name, contactPhone: c.phone })
                      }
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="">-- Select Contact --</option>
                    {contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Name</label>
                  <input
                    type="text"
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Due Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={form.dueAt}
                  onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>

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
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Task</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
