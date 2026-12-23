'use client'

import React, { useEffect, useState } from 'react'
import {
  Bot,
  CalendarClock,
  Newspaper,
  BookOpen,
  RefreshCw,
  Save,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
} from 'lucide-react'

interface AutomationConfig {
  dailyNewsAutoEnabled: boolean
  dailyNewsAutoPublish: boolean
  dailyNewsSearchQueries: string[]
  dailyNewsMaxPerRun: number
  dailyNewsLastRunAt: string
  dailyNewsLastStatus: string
  weeklyBlogAutoEnabled: boolean
  weeklyBlogAutoPublish: boolean
  weeklyBlogDayOfWeek: number
  weeklyBlogLastRunAt: string
  weeklyBlogLastStatus: string
  hasAiKey: boolean
  maskedAiKey: string
  nextWeeklyTopicTitle: string
  autoNewsCount: number
  autoBlogCount: number
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]

export function EditorialAutomationPanel({ onPostsUpdated }: { onPostsUpdated: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null)

  const [config, setConfig] = useState<AutomationConfig | null>(null)
  const [queriesText, setQueriesText] = useState('చౌటుప్పల్, Choutuppal, Choutuppal NH-65')
  const [aiKeyInput, setAiKeyInput] = useState('')

  const loadConfig = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/admin/editorial-automation')
      const data = await res.json()
      if (data.success && data.config) {
        setConfig(data.config)
        setQueriesText((data.config.dailyNewsSearchQueries || []).join(', '))
        setAiKeyInput(data.config.maskedAiKey || '')
      }
    } catch {
      // ignore initial error
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadConfig()
  }, [])

  const runAction = async (
    action: 'save_settings' | 'run_daily_news' | 'run_weekly_blog' | 'run_both' | 'refresh_photos'
  ) => {
    if (!config) return
    try {
      setBusyAction(action)
      setNotice(null)
      const res = await fetch('/api/admin/editorial-automation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          dailyNewsAutoEnabled: config.dailyNewsAutoEnabled,
          dailyNewsAutoPublish: config.dailyNewsAutoPublish,
          dailyNewsSearchQueries: queriesText,
          dailyNewsMaxPerRun: config.dailyNewsMaxPerRun,
          weeklyBlogAutoEnabled: config.weeklyBlogAutoEnabled,
          weeklyBlogAutoPublish: config.weeklyBlogAutoPublish,
          weeklyBlogDayOfWeek: config.weeklyBlogDayOfWeek,
          editorialAiApiKey: aiKeyInput,
        }),
      })
      const data = await res.json()
      if (data.success) {
        if (data.config) setConfig(data.config)
        setNotice({ ok: true, text: data.message || 'Done!' })
        if (action !== 'save_settings') {
          onPostsUpdated()
        }
      } else {
        setNotice({ ok: false, text: data.error || 'Automation action failed' })
      }
    } catch (err: any) {
      setNotice({ ok: false, text: err.message || 'Network error' })
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <div className="bg-gradient-to-br from-indigo-50/80 via-white to-amber-50/70 border border-indigo-200/80 rounded-2xl shadow-sm overflow-hidden">
      {/* Compact Header Strip */}
      <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">
                Auto-Pilot: Daily Choutuppal News &amp; Weekly Telugu Blog
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Cron: 7:00 AM IST Daily
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {loading
                ? 'Loading automation status...'
                : config
                  ? `Daily News: ${config.dailyNewsAutoEnabled ? 'ON' : 'Paused'} (${config.autoNewsCount} auto posts) • Weekly Blog: ${config.weeklyBlogAutoEnabled ? `Every ${WEEKDAYS[config.weeklyBlogDayOfWeek]}` : 'Paused'} (${config.autoBlogCount} auto guides)`
                  : 'Configure automated Choutuppal news search & weekly Telugu blogs.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading || busyAction !== null}
            onClick={() => runAction('run_daily_news')}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            {busyAction === 'run_daily_news' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Fetch Daily News</span>
          </button>

          <button
            type="button"
            disabled={loading || busyAction !== null}
            onClick={() => runAction('run_weekly_blog')}
            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            {busyAction === 'run_weekly_blog' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>Publish Weekly Blog</span>
          </button>

          <button
            type="button"
            disabled={loading || busyAction !== null}
            onClick={() => runAction('refresh_photos')}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
            title="Update duplicate/generic news covers with unique story-matched photos"
          >
            {busyAction === 'refresh_photos' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
            )}
            <span>Refresh Photos</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1"
          >
            <span>Settings</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`mx-4 sm:mx-5 mb-4 p-3 rounded-xl border text-xs flex items-center gap-2 ${
            notice.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Expanded Configuration Grid */}
      {expanded && config && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-indigo-100 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Daily News Search Settings */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <Newspaper className="w-4 h-4 text-blue-600" />
                  Daily News Search (Choutuppal)
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.dailyNewsAutoEnabled}
                    onChange={(e) =>
                      setConfig({ ...config, dailyNewsAutoEnabled: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-blue-600"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Search Keywords (comma separated)
                </label>
                <input
                  type="text"
                  value={queriesText}
                  onChange={(e) => setQueriesText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Publish Mode
                  </label>
                  <select
                    value={config.dailyNewsAutoPublish ? 'publish' : 'draft'}
                    onChange={(e) =>
                      setConfig({ ...config, dailyNewsAutoPublish: e.target.value === 'publish' })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="publish">Auto-Publish Live</option>
                    <option value="draft">Save as Draft</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Max News / Day
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={config.dailyNewsMaxPerRun}
                    onChange={(e) =>
                      setConfig({ ...config, dailyNewsMaxPerRun: Number(e.target.value) || 4 })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>

              {config.dailyNewsLastRunAt && (
                <p className="text-[10px] text-slate-500">
                  Last run: {new Date(config.dailyNewsLastRunAt).toLocaleString('en-IN')} —{' '}
                  {config.dailyNewsLastStatus}
                </p>
              )}
            </div>

            {/* Weekly Blog Settings */}
            <div className="bg-white rounded-xl border border-slate-200/80 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  Weekly Telugu Blog (Once a Week)
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.weeklyBlogAutoEnabled}
                    onChange={(e) =>
                      setConfig({ ...config, weeklyBlogAutoEnabled: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-amber-600"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Publish Day
                  </label>
                  <select
                    value={config.weeklyBlogDayOfWeek}
                    onChange={(e) =>
                      setConfig({ ...config, weeklyBlogDayOfWeek: Number(e.target.value) })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    {WEEKDAYS.map((day, i) => (
                      <option key={day} value={i}>
                        Every {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Publish Mode
                  </label>
                  <select
                    value={config.weeklyBlogAutoPublish ? 'publish' : 'draft'}
                    onChange={(e) =>
                      setConfig({ ...config, weeklyBlogAutoPublish: e.target.value === 'publish' })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    <option value="publish">Auto-Publish Live</option>
                    <option value="draft">Save as Draft</option>
                  </select>
                </div>
              </div>

              <div className="bg-amber-50/70 border border-amber-200/70 rounded-lg p-2.5 text-[11px] text-amber-950">
                <span className="font-bold inline-flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5" /> Next Scheduled Topic:
                </span>
                <p className="font-telugu mt-0.5 line-clamp-1">{config.nextWeeklyTopicTitle}</p>
              </div>

              {config.weeklyBlogLastRunAt && (
                <p className="text-[10px] text-slate-500">
                  Last run: {new Date(config.weeklyBlogLastRunAt).toLocaleString('en-IN')} —{' '}
                  {config.weeklyBlogLastStatus}
                </p>
              )}
            </div>
          </div>

          {/* Optional AI Key + Save */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[240px]">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Optional Gemini / OpenAI API Key{' '}
                <span className="text-slate-400 font-normal">
                  (free Telugu RSS &amp; Smart Generator works without any key; add AIza... or sk-... for full AI rewrites)
                </span>
              </label>
              <input
                type="password"
                value={aiKeyInput}
                onChange={(e) => setAiKeyInput(e.target.value)}
                placeholder="AIza... (Gemini) or sk-... (OpenAI) — optional"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => runAction('save_settings')}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              {busyAction === 'save_settings' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Save Automation Settings</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
