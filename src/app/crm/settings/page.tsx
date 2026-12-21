'use client'

import React, { useEffect, useState } from 'react'
import {
  Settings,
  Key,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Radio,
  Flame,
  Send,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'

export default function CRMSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [phoneId, setPhoneId] = useState('')
  const [wabaId, setWabaId] = useState('')
  const [verifyToken, setVerifyToken] = useState('choutuppal_verify_token')
  const [token, setToken] = useState('')
  const [syncListings, setSyncListings] = useState(true)
  const [autoSendPhoto, setAutoSendPhoto] = useState(true)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [copiedUrl, setCopiedUrl] = useState(false)

  // Advanced CRM Scoring & Follow-up Rules
  const [autoAssign, setAutoAssign] = useState(true)
  const [hotThreshold, setHotThreshold] = useState(70)
  const [warmThreshold, setWarmThreshold] = useState(40)
  const [followupHours, setFollowupHours] = useState(24)
  const [workingHours, setWorkingHours] = useState('9:00 AM - 8:00 PM IST')

  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null)

  const loadSettings = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/admin/settings')
      const data = await res.json()
      if (data.success && data.settings) {
        const s = data.settings
        setPhoneId(s.whatsappPhoneNumberId || '')
        setWabaId(s.whatsappBusinessAccountId || '')
        setVerifyToken(s.whatsappVerifyToken || 'choutuppal_verify_token')
        setToken(s.maskedToken || '')
        setSyncListings(s.syncListingsToCrmFlow !== false)
        setAutoSendPhoto(s.autoSendListingPhotoInChat !== false)
        setAutoAssign(s.crmAutoAssignEnabled !== false)
        setHotThreshold(Number(s.crmLeadScoreHotThreshold) || 70)
        setWarmThreshold(Number(s.crmLeadScoreWarmThreshold) || 40)
        setFollowupHours(Number(s.crmDefaultFollowupHours) || 24)
        setWorkingHours(s.crmWorkingHoursText || '9:00 AM - 8:00 PM IST')
        if (data.webhookCallbackUrl) setWebhookUrl(data.webhookCallbackUrl)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load CRM settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSettings()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSaving(true)
      setError(null)
      setSavedNotice(null)
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          whatsappPhoneNumberId: phoneId,
          whatsappBusinessAccountId: wabaId,
          whatsappVerifyToken: verifyToken,
          whatsappToken: token,
          syncListingsToCrmFlow: syncListings,
          autoSendListingPhotoInChat: autoSendPhoto,
          crmAutoAssignEnabled: autoAssign,
          crmLeadScoreHotThreshold: hotThreshold,
          crmLeadScoreWarmThreshold: warmThreshold,
          crmDefaultFollowupHours: followupHours,
          crmWorkingHoursText: workingHours,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setSavedNotice('CRM & WhatsApp API settings saved successfully!')
        loadSettings()
      } else {
        setError(data.error || 'Failed to save CRM settings')
      }
    } catch (err: any) {
      setError(err.message || 'Network error saving settings')
    } finally {
      setSaving(false)
    }
  }

  const handleTestConnection = async () => {
    try {
      setTesting(true)
      setTestResult(null)
      const res = await fetch('/api/admin/settings/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'test_connection',
          whatsappPhoneNumberId: phoneId,
          whatsappToken: token,
        }),
      })
      const data = await res.json()
      setTestResult({
        ok: Boolean(data.success),
        text: data.message || data.error || (data.success ? 'Meta WhatsApp API Connected!' : 'Connection test failed'),
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50">
      <AdminHeader
        title="CRM & WhatsApp Cloud API Settings"
        subtitle="Configure WhatsApp Business Cloud API, Webhook URL, Lead Scoring rules & Auto-Followup defaults"
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto w-full">
        {savedNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{savedNotice}</span>
          </div>
        )}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-slate-500 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
            <span>Loading CRM configuration...</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {/* Section 1: WhatsApp Cloud API */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Key className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-black text-slate-900">WhatsApp Cloud API Credentials</h3>
                </div>
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestConnection}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>{testing ? 'Testing...' : 'Test API Connection'}</span>
                </button>
              </div>

              {testResult && (
                <div
                  className={`p-3 rounded-xl text-xs border ${
                    testResult.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {testResult.text}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Phone Number ID
                  </label>
                  <input
                    type="text"
                    value={phoneId}
                    onChange={(e) => setPhoneId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Business Account ID (WABA)
                  </label>
                  <input
                    type="text"
                    value={wabaId}
                    onChange={(e) => setWabaId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Permanent System User Access Token
                </label>
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="EAA..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Webhook Callback URL
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={webhookUrl || 'https://choutuppal.in/api/whatsapp/webhook'}
                      className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-600"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(webhookUrl || 'https://choutuppal.in/api/whatsapp/webhook')
                        setCopiedUrl(true)
                        setTimeout(() => setCopiedUrl(false), 1800)
                      }}
                      className="px-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Webhook Verify Token
                  </label>
                  <input
                    type="text"
                    value={verifyToken}
                    onChange={(e) => setVerifyToken(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Lead Scoring & CRM Rules */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Flame className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-black text-slate-900">
                  Lead Scoring, Auto-Followup &amp; Bot Rules
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hot Lead Min Score
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={95}
                    value={hotThreshold}
                    onChange={(e) => setHotThreshold(Number(e.target.value) || 70)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Warm Lead Min Score
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={69}
                    value={warmThreshold}
                    onChange={(e) => setWarmThreshold(Number(e.target.value) || 40)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Default Follow-up (Hours)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={followupHours}
                    onChange={(e) => setFollowupHours(Number(e.target.value) || 24)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Support Hours Label
                  </label>
                  <input
                    type="text"
                    value={workingHours}
                    onChange={(e) => setWorkingHours(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                  <span className="text-xs font-bold text-slate-800">
                    Auto-sync approved listings into WhatsApp Bot Menu
                  </span>
                  <input
                    type="checkbox"
                    checked={syncListings}
                    onChange={(e) => setSyncListings(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                  <span className="text-xs font-bold text-slate-800">
                    Send business cover photo automatically in WhatsApp replies
                  </span>
                  <input
                    type="checkbox"
                    checked={autoSendPhoto}
                    onChange={(e) => setAutoSendPhoto(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                  <span className="text-xs font-bold text-slate-800">
                    Auto-assign new inbound WhatsApp leads to active franchise staff
                  </span>
                  <input
                    type="checkbox"
                    checked={autoAssign}
                    onChange={(e) => setAutoAssign(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-emerald-600"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>{saving ? 'Saving CRM Settings...' : 'Save CRM Configuration'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
