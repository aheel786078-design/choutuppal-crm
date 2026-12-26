'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Settings,
  ShieldCheck,
  Check,
  Key,
  Smartphone,
  Globe,
  Save,
  Loader2,
  AlertCircle,
  Copy,
  Info,
  Send,
  Activity,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Building2,
  Radio,
  MessageSquare,
  Instagram,
  Clapperboard,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'

interface DiagnosticResult {
  webhook: { ok: boolean; status: string; url: string; details?: string }
  metaPhoneApi: { ok: boolean; status: string; details?: any; error?: string; hint?: string }
  metaWabaApi?: { ok: boolean; status: string; details?: any; error?: string }
  testMessage?: { ok: boolean; status: string; recipientPhone?: string; details?: string }
  overallStatus: 'PASS' | 'PARTIAL' | 'FAIL'
}

interface ActivityItem {
  id: string
  phone: string
  contactName?: string
  direction: 'inbound' | 'outbound'
  messageText: string
  status: string
  errorDetails?: string
  createdAt: string
}

export default function SettingsAdminPage() {
  const [token, setToken] = useState('')
  const [phoneId, setPhoneId] = useState('')
  const [wabaId, setWabaId] = useState('')
  const [verifyToken, setVerifyToken] = useState('choutuppal_verify_token')
  const [syncListings, setSyncListings] = useState(true)
  const [autoSendPhoto, setAutoSendPhoto] = useState(true)
  const [showOfficialGuarantee, setShowOfficialGuarantee] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState('')
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([])

  const [copiedUrl, setCopiedUrl] = useState(false)
  const [copiedToken, setCopiedToken] = useState(false)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Testing API Connection State
  const [testingConnection, setTestingConnection] = useState(false)
  const [diagnosticResult, setDiagnosticResult] = useState<DiagnosticResult | null>(null)
  const [testPhone, setTestPhone] = useState('')
  const [sendingTestMsg, setSendingTestMsg] = useState(false)
  const [testMsgStatus, setTestMsgStatus] = useState<{ ok: boolean; message: string } | null>(null)

  // 2-Step Phone Registration State
  const [registerPin, setRegisterPin] = useState('123456')
  const [registeringPhone, setRegisteringPhone] = useState(false)
  const [registerMsg, setRegisterMsg] = useState<{ ok: boolean; message: string } | null>(null)

  // Instagram Reels Auto-Sync State
  const [igUsername, setIgUsername] = useState('choutuppalapp')
  const [igUserId, setIgUserId] = useState('')
  const [igToken, setIgToken] = useState('')
  const [igAutoSync, setIgAutoSync] = useState(true)
  const [igLastSyncedAt, setIgLastSyncedAt] = useState('')
  const [igSyncError, setIgSyncError] = useState('')
  const [hasIgToken, setHasIgToken] = useState(false)
  const [syncingIg, setSyncingIg] = useState(false)
  const [igSyncStatus, setIgSyncStatus] = useState<{ ok: boolean; message: string } | null>(null)

  // Zero-Risk Social Auto-Publish & Telegram Bridge State
  const [socialAutoPublish, setSocialAutoPublish] = useState(false)
  const [socialPublishNews, setSocialPublishNews] = useState(true)
  const [socialPublishBlogs, setSocialPublishBlogs] = useState(true)
  const [socialPublishListings, setSocialPublishListings] = useState(true)
  const [fbPageId, setFbPageId] = useState('')
  const [fbPageToken, setFbPageToken] = useState('')
  const [igPublishEnabled, setIgPublishEnabled] = useState(false)
  const [waForwardEnabled, setWaForwardEnabled] = useState(true)
  const [waForwardPhone, setWaForwardPhone] = useState('9441348175')
  const [tgBotToken, setTgBotToken] = useState('')
  const [tgChannelUsername, setTgChannelUsername] = useState('')
  const [tgAutoPublishSite, setTgAutoPublishSite] = useState(true)
  const [tgWebhookUrl, setTgWebhookUrl] = useState('')
  const [socialLogs, setSocialLogs] = useState<any[]>([])
  const [socialBusy, setSocialBusy] = useState(false)
  const [socialActionMsg, setSocialActionMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const handleRegisterPhone = async () => {
    setRegisteringPhone(true)
    setRegisterMsg(null)
    try {
      const res = await fetch('/api/admin/settings/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register_phone',
          whatsappPhoneNumberId: phoneId,
          whatsappToken: token,
          pin: registerPin || '123456',
        }),
      })
      const data = await res.json()
      if (data.success) {
        setRegisterMsg({ ok: true, message: data.message || 'ఫోన్ నంబర్ విజయవంతంగా రిజిస్టర్ అయింది!' })
        setTimeout(() => handleTestConnection(), 1500)
      } else {
        setRegisterMsg({ ok: false, message: data.error || 'రిజిస్ట్రేషన్ విఫలమైంది.' })
      }
    } catch (err: any) {
      setRegisterMsg({ ok: false, message: err.message || 'నెట్‌వర్క్ ఎర్రర్.' })
    } finally {
      setRegisteringPhone(false)
    }
  }

  const fetchSettings = async () => {
    try {
      setLoading(true)
      setErrorMsg(null)
      const res = await fetch('/api/admin/settings')
      const data = await res.json()
      if (data.success && data.settings) {
        setPhoneId(data.settings.whatsappPhoneNumberId || '')
        setWabaId(data.settings.whatsappBusinessAccountId || '')
        setVerifyToken(data.settings.whatsappVerifyToken || 'choutuppal_verify_token')
        setToken(data.settings.maskedToken || '')
        setSyncListings(data.settings.syncListingsToCrmFlow !== false)
        setAutoSendPhoto(data.settings.autoSendListingPhotoInChat !== false)
        setShowOfficialGuarantee(Boolean(data.settings.showOfficialGuarantee))
        setIgUsername(data.settings.instagramUsername || 'choutuppalapp')
        setIgUserId(data.settings.instagramUserId || '')
        setIgToken(data.settings.maskedInstagramToken || '')
        setIgAutoSync(data.settings.instagramAutoSync !== false)
        setIgLastSyncedAt(data.settings.instagramLastSyncedAt || '')
        setIgSyncError(data.settings.instagramSyncError || '')
        setHasIgToken(Boolean(data.settings.hasInstagramToken))
        setSocialAutoPublish(Boolean(data.settings.socialAutoPublishEnabled))
        setSocialPublishNews(data.settings.socialAutoPublishNews !== false)
        setSocialPublishBlogs(data.settings.socialAutoPublishBlogs !== false)
        setSocialPublishListings(data.settings.socialAutoPublishListings !== false)
        setFbPageId(data.settings.facebookPageId || '')
        setFbPageToken(data.settings.maskedFacebookToken || '')
        setIgPublishEnabled(Boolean(data.settings.instagramPublishEnabled))
        setWaForwardEnabled(data.settings.whatsappChannelForwardEnabled !== false)
        setWaForwardPhone(data.settings.whatsappForwardPhone || '9441348175')
        setTgBotToken(data.settings.maskedTelegramToken || '')
        setTgChannelUsername(data.settings.telegramChannelUsername || '')
        setTgAutoPublishSite(data.settings.telegramAutoPublishToSite !== false)
        setTgWebhookUrl(data.settings.telegramWebhookUrl || '')
        setSocialLogs(data.settings.socialPublishLogs || [])
        if (data.webhookCallbackUrl) {
          setWebhookUrl(data.webhookCallbackUrl.replace(/\s+/g, ''))
        }
        if (data.recentActivity) {
          setRecentActivity(data.recentActivity)
        }
      } else {
        setErrorMsg(data.error || 'Failed to load system settings')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error fetching settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg(null)

    try {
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
          showOfficialGuarantee: showOfficialGuarantee,
          instagramUsername: igUsername,
          instagramUserId: igUserId,
          instagramAccessToken: igToken,
          instagramAutoSync: igAutoSync,
          socialAutoPublishEnabled: socialAutoPublish,
          socialAutoPublishNews: socialPublishNews,
          socialAutoPublishBlogs: socialPublishBlogs,
          socialAutoPublishListings: socialPublishListings,
          facebookPageId: fbPageId,
          facebookPageAccessToken: fbPageToken,
          instagramPublishEnabled: igPublishEnabled,
          whatsappChannelForwardEnabled: waForwardEnabled,
          whatsappForwardPhone: waForwardPhone,
          telegramBotToken: tgBotToken,
          telegramChannelUsername: tgChannelUsername,
          telegramAutoPublishToSite: tgAutoPublishSite,
        }),
      })

      const data = await res.json()
      if (data.success) {
        const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        setSavedAt(timeStr)
        fetchSettings()
      } else {
        setErrorMsg(data.error || 'Failed to save settings')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error saving settings')
    } finally {
      setSaving(false)
    }
  }

  const handleSyncInstagramReels = async () => {
    setSyncingIg(true)
    setIgSyncStatus(null)
    try {
      const res = await fetch('/api/admin/instagram-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instagramUsername: igUsername,
          instagramUserId: igUserId,
          instagramAccessToken: igToken,
          instagramAutoSync: igAutoSync,
          socialAutoPublishEnabled: socialAutoPublish,
          socialAutoPublishNews: socialPublishNews,
          socialAutoPublishBlogs: socialPublishBlogs,
          socialAutoPublishListings: socialPublishListings,
          facebookPageId: fbPageId,
          facebookPageAccessToken: fbPageToken,
          instagramPublishEnabled: igPublishEnabled,
          whatsappChannelForwardEnabled: waForwardEnabled,
          whatsappForwardPhone: waForwardPhone,
          telegramBotToken: tgBotToken,
          telegramChannelUsername: tgChannelUsername,
          telegramAutoPublishToSite: tgAutoPublishSite,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setIgSyncStatus({
          ok: true,
          message: data.message || `Synced ${data.syncedCount ?? 0} Instagram Reels from @${data.username || igUsername}`,
        })
        fetchSettings()
      } else {
        setIgSyncStatus({
          ok: false,
          message: data.error || 'Failed to sync Instagram Reels',
        })
      }
    } catch (err: any) {
      setIgSyncStatus({
        ok: false,
        message: err.message || 'Network error syncing Instagram Reels',
      })
    } finally {
      setSyncingIg(false)
    }
  }

  const handleTestConnection = async () => {
    setTestingConnection(true)
    setDiagnosticResult(null)
    setTestMsgStatus(null)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/admin/settings/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          whatsappPhoneNumberId: phoneId,
          whatsappBusinessAccountId: wabaId,
          whatsappVerifyToken: verifyToken,
          whatsappToken: token,
        }),
      })

      const data = await res.json()
      if (data.success && data.diagnostics) {
        setDiagnosticResult(data.diagnostics)
      } else {
        setErrorMsg(data.error || 'Connection test could not be completed')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error during connection test')
    } finally {
      setTestingConnection(false)
    }
  }

  const handleSendTestMessage = async () => {
    if (!testPhone || testPhone.replace(/\D/g, '').length < 10) {
      setTestMsgStatus({ ok: false, message: 'దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్‌ను నమోదు చేయండి' })
      return
    }

    setSendingTestMsg(true)
    setTestMsgStatus(null)

    try {
      const res = await fetch('/api/admin/settings/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          whatsappPhoneNumberId: phoneId,
          whatsappBusinessAccountId: wabaId,
          whatsappVerifyToken: verifyToken,
          whatsappToken: token,
          testPhone,
        }),
      })

      const data = await res.json()
      if (data.success && data.diagnostics?.testMessage) {
        const tm = data.diagnostics.testMessage
        if (tm.ok) {
          setTestMsgStatus({
            ok: true,
            message: `✅ టెస్ట్ మెసేజ్ ${testPhone} కు విజయవంతంగా పంపబడింది! మీ వాట్సాప్ చెక్ చేయండి.`,
          })
          fetchSettings() // refresh activity
        } else {
          setTestMsgStatus({
            ok: false,
            message: `❌ టెస్ట్ మెసేజ్ విఫలమైంది: ${tm.details}`,
          })
        }
      } else {
        setTestMsgStatus({
          ok: false,
          message: data.error || 'Failed to dispatch test message',
        })
      }
    } catch (err: any) {
      setTestMsgStatus({
        ok: false,
        message: err.message || 'Network error dispatching test message',
      })
    } finally {
      setSendingTestMsg(false)
    }
  }

  const rawWebhook = webhookUrl || (typeof window !== 'undefined' ? `${window.location.origin}/api/whatsapp/webhook` : 'https://choutuppal.in/api/whatsapp/webhook')
  const liveWebhook = rawWebhook.replace(/\s+/g, '')

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-50 text-slate-900 pb-12">
      <AdminHeader
        title="WhatsApp Cloud API & System Settings"
        subtitle="Manage Meta Cloud API credentials, webhook endpoints, live test connections & incoming logs"
        onRefresh={fetchSettings}
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-6xl mx-auto w-full">
        {/* Saved Confirmation Alert */}
        {savedAt && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>కాన్ఫిగరేషన్ విజయవంతంగా సేవ్ చేయబడింది! ({savedAt})</span>
            </div>
            <button
              onClick={() => setSavedAt(null)}
              className="text-emerald-700 hover:text-emerald-900 text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-800 text-xs font-semibold flex items-center gap-2 shadow-sm">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* WhatsApp Live Inbox Direct Action Banner */}
        <div className="p-5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white rounded-2xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0 border border-white/20">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white">WhatsApp Live Inbox (లైవ్ ఇన్‌బాక్స్)</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white uppercase tracking-wider">
                  2-Way Chat
                </span>
              </div>
              <p className="text-xs text-emerald-100 mt-0.5">
                కస్టమర్లతో నేరుగా 2-Way చాట్ చేయండి, రిప్లైలు పంపండి మరియు మెసేజ్ హిస్టరీని చూడండి.
              </p>
            </div>
          </div>
          <Link
            href="/admin/inbox"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-emerald-800 hover:bg-emerald-50 active:bg-emerald-100 rounded-xl font-bold text-xs shadow-sm transition-all shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <span>ఓపెన్ లైవ్ ఇన్‌బాక్స్ (Open Inbox) →</span>
          </Link>
        </div>

        {/* 1. CREDENTIALS CONFIGURATION FORM */}
        <form onSubmit={handleSave} className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-sm text-slate-900">Meta WhatsApp Cloud API Configuration</h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
              Meta Graph API v21.0
            </span>
          </div>

          {/* Access Token */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              WhatsApp Permanent Access Token (System User Token)
            </label>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="EAAX... (Leave unchanged or paste new permanent token)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-500"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              Meta Business Settings ➔ System Users ➔ Generate Token (Select <code className="bg-slate-100 px-1 py-0.2 rounded font-mono">whatsapp_business_messaging</code>). 24-hour temporary tokens will stop working after 1 day.
            </span>
          </div>

          {/* Phone Number ID & WABA ID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number ID
              </label>
              <input
                type="text"
                value={phoneId}
                onChange={(e) => setPhoneId(e.target.value)}
                placeholder="e.g. 1417321214786767"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Found in Meta Developer Portal ➔ WhatsApp ➔ API Setup
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                WhatsApp Business Account ID (WABA ID)
              </label>
              <input
                type="text"
                value={wabaId}
                onChange={(e) => setWabaId(e.target.value)}
                placeholder="e.g. 109848012345678"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Found in Meta Developer Portal ➔ WhatsApp ➔ API Setup (Account ID)
              </span>
            </div>
          </div>

          {/* Webhook Verify Token */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Webhook Verify Token
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
                placeholder="choutuppal_verify_token"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(verifyToken || 'choutuppal_verify_token')
                  setCopiedToken(true)
                  setTimeout(() => setCopiedToken(false), 2000)
                }}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer transition-all"
              >
                {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedToken ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Enter this exact string in Meta Developer Portal Webhook Verify Token field
            </span>
          </div>

          {/* Webhook Callback URL */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Live Webhook Callback URL (Copy &amp; Paste in Meta Console)
            </label>
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs font-mono text-emerald-700 flex items-center justify-between gap-2">
              <span className="truncate select-all font-semibold">{liveWebhook}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(liveWebhook)
                  setCopiedUrl(true)
                  setTimeout(() => setCopiedUrl(false), 2000)
                }}
                className="px-3 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700 flex items-center gap-1 shrink-0 cursor-pointer transition-all shadow-sm"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied URL!' : 'Copy URL'}</span>
              </button>
            </div>
          </div>

          {/* Sync Rules */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <h4 className="font-bold text-xs text-slate-900">CRM &amp; Directory Sync Rules</h4>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-900 block">Automatic Merchant Sync</span>
                <span className="text-[11px] text-slate-500">Sync listing owners to CRM Contacts as WON merchant leads</span>
              </div>
              <input
                type="checkbox"
                checked={syncListings}
                onChange={(e) => setSyncListings(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-900 block">Auto-Send Photo Cards in Chat</span>
                <span className="text-[11px] text-slate-500">Send rich photo cards automatically when matching directory inquiries</span>
              </div>
              <input
                type="checkbox"
                checked={autoSendPhoto}
                onChange={(e) => setAutoSendPhoto(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <span className="text-xs font-semibold text-slate-900 block">చౌటుప్పల్ అధికారిక గ్యారంటీ బ్యాడ్జ్ (Official Directory Guarantee)</span>
                <span className="text-[11px] text-slate-500">లిస్టింగ్ పేజీల్లో 'చౌటుప్పల్ అధికారిక గ్యారంటీ' బాక్స్‌ను ప్రదర్శించు (డిఫాల్ట్‌గా ఆఫ్‌లో ఉంటుంది)</span>
              </div>
              <input
                type="checkbox"
                checked={showOfficialGuarantee}
                onChange={(e) => setShowOfficialGuarantee(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Save Button */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <span className="text-[11px] text-slate-500">
              {savedAt ? `చివరిగా సేవ్ చేయబడిన సమయం: ${savedAt}` : 'మార్పులు చేసిన తర్వాత సేవ్ చేయండి'}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
            </button>
          </div>
        </form>

        {/* INSTAGRAM REELS AUTO-SYNC (@choutuppalapp -> /shorts) */}
        <div id="instagram" className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shrink-0">
                <Instagram className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Instagram Reels Auto-Sync (@{igUsername || 'choutuppalapp'})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Reels posted on your connected Instagram account sync automatically to <code className="text-pink-600">/shorts</code>
                </p>
              </div>
            </div>
            <span
              className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                hasIgToken ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {hasIgToken ? 'Token Connected' : 'Access Token Required'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Instagram Username</label>
              <input
                type="text"
                value={igUsername}
                onChange={(e) => setIgUsername(e.target.value)}
                placeholder="choutuppalapp"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Instagram Business / Graph User ID <span className="text-slate-400 font-normal">(optional for IG* tokens)</span>
              </label>
              <input
                type="text"
                value={igUserId}
                onChange={(e) => setIgUserId(e.target.value)}
                placeholder="17841400000000000"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-pink-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Instagram Graph API Access Token
            </label>
            <input
              type="password"
              value={igToken}
              onChange={(e) => setIgToken(e.target.value)}
              placeholder="Paste long-lived Instagram token (IG... or EAA...)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-pink-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={igAutoSync}
                onChange={(e) => setIgAutoSync(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-pink-600 focus:ring-pink-500"
              />
              <span className="text-xs font-semibold text-slate-700">
                Auto-sync latest Reels when visitors open /shorts (5-min cache)
              </span>
            </label>

            <button
              type="button"
              onClick={handleSyncInstagramReels}
              disabled={syncingIg}
              className="px-5 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
            >
              {syncingIg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clapperboard className="w-3.5 h-3.5" />}
              <span>{syncingIg ? 'Syncing Reels...' : 'Save & Sync Instagram Reels'}</span>
            </button>
          </div>

          {igLastSyncedAt && (
            <p className="text-[11px] text-slate-500">
              Last synced: <span className="font-mono">{new Date(igLastSyncedAt).toLocaleString('en-IN')}</span>
            </p>
          )}

          {(igSyncStatus || igSyncError) && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                igSyncStatus?.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {igSyncStatus?.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{igSyncStatus?.message || igSyncError}</span>
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-[11px] text-slate-600 space-y-1">
            <p className="font-bold text-slate-800">Quick Setup Guide (Meta Instagram Graph API):</p>
            <p>1. Make sure <code className="text-pink-700">@choutuppalapp</code> is a Professional (Business/Creator) Instagram account.</p>
            <p>2. In Meta Developer App → Instagram API with Instagram Login (or Facebook Login), generate a Long-Lived Access Token with <code className="text-slate-800">instagram_basic</code> / <code className="text-slate-800">instagram_business_basic</code> permission.</p>
            <p>3. Paste the token above and click <strong>Save &amp; Sync Instagram Reels</strong> (or set <code className="text-slate-800">INSTAGRAM_ACCESS_TOKEN</code> in Vercel environment variables).</p>
          </div>
        </div>

        {/* 1C. ZERO-RISK SOCIAL AUTO-PUBLISH & TELEGRAM BRIDGE HUB */}
        <div id="social" className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-emerald-600 text-white grid place-items-center shadow-sm">
                <Send className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Zero-Risk Auto-Publish Hub (Facebook + Instagram + Telegram → WhatsApp Forward)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Auto-post new News, Blogs &amp; Approved Listings safely without WhatsApp ban risk.
                </p>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
              <input
                type="checkbox"
                checked={socialAutoPublish}
                onChange={(e) => setSocialAutoPublish(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>Enable Master Auto-Publish</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={socialPublishNews} onChange={(e) => setSocialPublishNews(e.target.checked)} />
              <span className="font-semibold">Auto-Post News</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={socialPublishBlogs} onChange={(e) => setSocialPublishBlogs(e.target.checked)} />
              <span className="font-semibold">Auto-Post Blogs</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input type="checkbox" checked={socialPublishListings} onChange={(e) => setSocialPublishListings(e.target.checked)} />
              <span className="font-semibold">Auto-Post Listings</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
              <input type="checkbox" checked={igPublishEnabled} onChange={(e) => setIgPublishEnabled(e.target.checked)} />
              <span className="font-semibold text-emerald-900">Publish to IG Feed</span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Facebook Page ID</label>
              <input
                type="text"
                value={fbPageId}
                onChange={(e) => setFbPageId(e.target.value)}
                placeholder="e.g. 123456789012345"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">Facebook Page Access Token</label>
              <input
                type="password"
                value={fbPageToken}
                onChange={(e) => setFbPageToken(e.target.value)}
                placeholder="EAAG... (Page token with pages_manage_posts)"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">WhatsApp 1-Tap Channel Forward Phone (Zero Ban Risk)</label>
              <div className="flex items-center gap-2">
                <input
                  type="tel"
                  value={waForwardPhone}
                  onChange={(e) => setWaForwardPhone(e.target.value)}
                  placeholder="9441348175"
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-slate-900 outline-none focus:border-emerald-500"
                />
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 shrink-0">
                  <input
                    type="checkbox"
                    checked={waForwardEnabled}
                    onChange={(e) => setWaForwardEnabled(e.target.checked)}
                  />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">RSS 2.0 Feed (Make.com / Zapier Ready)</label>
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono text-blue-700 truncate">
                https://choutuppal.in/rss.xml
              </div>
            </div>
          </div>

          {/* Telegram Channel -> App + FB + Insta + WA Forward Bridge */}
          <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-extrabold text-sky-950">Telegram Channel Bridge (@BotFather Webhook)</h4>
                <p className="text-[11px] text-sky-800">
                  Add your bot as Admin in your Telegram Channel — posts auto-sync to Choutuppal.in, Facebook, Instagram &amp; WhatsApp Ready-to-Forward!
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 font-bold text-sky-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tgAutoPublishSite}
                  onChange={(e) => setTgAutoPublishSite(e.target.checked)}
                />
                <span>Auto-Publish to Site</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="password"
                value={tgBotToken}
                onChange={(e) => setTgBotToken(e.target.value)}
                placeholder="Telegram Bot Token (123456:ABC-DEF...)"
                className="bg-white border border-sky-200 rounded-xl px-3 py-2 font-mono text-slate-900 outline-none focus:border-sky-500"
              />
              <input
                type="text"
                value={tgChannelUsername}
                onChange={(e) => setTgChannelUsername(e.target.value)}
                placeholder="Allowed Channel @username or Chat ID (optional)"
                className="bg-white border border-sky-200 rounded-xl px-3 py-2 font-mono text-slate-900 outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={socialBusy}
                onClick={async () => {
                  setSocialBusy(true)
                  setSocialActionMsg(null)
                  try {
                    const res = await fetch('/api/admin/social-syndicate', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'register_telegram_webhook', telegramBotToken: tgBotToken }),
                    })
                    const data = await res.json()
                    setSocialActionMsg({ ok: Boolean(data.success), text: data.message || data.error })
                  } catch (e: any) {
                    setSocialActionMsg({ ok: false, text: e?.message || 'Network error' })
                  } finally {
                    setSocialBusy(false)
                  }
                }}
                className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs disabled:opacity-50"
              >
                {socialBusy ? 'Working...' : '1-Click Connect Telegram Webhook'}
              </button>

              <button
                type="button"
                disabled={socialBusy}
                onClick={async () => {
                  setSocialBusy(true)
                  setSocialActionMsg(null)
                  try {
                    const res = await fetch('/api/admin/social-syndicate', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'test_forward_card' }),
                    })
                    const data = await res.json()
                    if (Array.isArray(data.logs)) setSocialLogs(data.logs)
                    setSocialActionMsg({ ok: Boolean(data.success), text: data.message || data.error })
                  } catch (e: any) {
                    setSocialActionMsg({ ok: false, text: e?.message || 'Network error' })
                  } finally {
                    setSocialBusy(false)
                  }
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs disabled:opacity-50"
              >
                Send Test WhatsApp Forward Card
              </button>

              {tgWebhookUrl && (
                <span className="text-[10px] font-mono text-sky-800 truncate">
                  Webhook: {tgWebhookUrl}
                </span>
              )}
            </div>

            {socialActionMsg && (
              <div
                className={`p-2.5 rounded-xl border text-xs font-medium ${
                  socialActionMsg.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {socialActionMsg.text}
              </div>
            )}
          </div>

          {socialLogs.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800">Recent Social Auto-Publish Log</h4>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden text-[11px]">
                {socialLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="p-2.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="uppercase font-extrabold text-[9px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 mr-1.5">
                        {log.contentType}
                      </span>
                      <span className="font-semibold text-slate-900 truncate">{log.title}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                      <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200">FB: {log.fbStatus}</span>
                      <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200">IG: {log.igStatus}</span>
                      <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200">WA: {log.waStatus}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-500">
            Note: Click <strong>Save Settings</strong> above after editing Facebook Page / Telegram / Forward Phone fields.
          </p>
        </div>

        {/* 2. TEST API CONNECTION & LIVE DIAGNOSTICS */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-blue-600 animate-pulse" />
              <h3 className="font-bold text-sm text-slate-900">API Connection Test &amp; Live Diagnostics</h3>
            </div>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testingConnection}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-blue-600/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {testingConnection ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              <span>{testingConnection ? 'Testing Connection...' : 'Test API Connection'}</span>
            </button>
          </div>

          <p className="text-xs text-slate-600">
            పై కాన్ఫిగరేషన్ ఆధారంగా Meta Graph API సర్వర్లను మరియు మన Webhook ని తనిఖీ చేసి, కనెక్షన్ యాక్టివ్‌గా ఉందో లేదో క్షణాల్లో నిర్ధారిస్తుంది.
          </p>

          {/* Diagnostic Result Cards */}
          {diagnosticResult && (
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Webhook Check */}
                <div className={`p-4 rounded-xl border ${diagnosticResult.webhook.ok ? 'bg-emerald-50/70 border-emerald-200' : 'bg-red-50/70 border-red-200'} space-y-1.5`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-slate-700" />
                      1. Webhook Endpoint
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${diagnosticResult.webhook.ok ? 'bg-emerald-200 text-emerald-900' : 'bg-red-200 text-red-900'}`}>
                      {diagnosticResult.webhook.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {diagnosticResult.webhook.details}
                  </p>
                </div>

                {/* Meta Graph API Check */}
                <div className={`p-4 rounded-xl border ${diagnosticResult.metaPhoneApi.ok ? 'bg-emerald-50/70 border-emerald-200' : 'bg-red-50/70 border-red-200'} space-y-1.5`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-slate-700" />
                      2. Meta Graph API
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${diagnosticResult.metaPhoneApi.ok ? 'bg-emerald-200 text-emerald-900' : 'bg-red-200 text-red-900'}`}>
                      {diagnosticResult.metaPhoneApi.status}
                    </span>
                  </div>
                  {diagnosticResult.metaPhoneApi.ok ? (
                    <div className="text-[11px] text-slate-700 space-y-1 font-sans">
                      <div><strong>ఫోన్ నంబర్:</strong> {diagnosticResult.metaPhoneApi.details?.displayPhoneNumber}</div>
                      <div><strong>బిజినెస్ పేరు:</strong> {diagnosticResult.metaPhoneApi.details?.verifiedName}</div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span><strong>క్వాలిటీ:</strong> <span className="text-emerald-700 font-bold">{diagnosticResult.metaPhoneApi.details?.qualityRating}</span></span>
                        <span>|</span>
                        <span><strong>స్థితి:</strong> <span className={diagnosticResult.metaPhoneApi.details?.verificationStatus === 'EXPIRED' ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>{diagnosticResult.metaPhoneApi.details?.verificationStatus}</span></span>
                      </div>

                      {/* 2-Step Registration PIN if status is EXPIRED */}
                      {diagnosticResult.metaPhoneApi.details?.verificationStatus === 'EXPIRED' && (
                        <div className="mt-2.5 p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs">
                          <div className="flex items-center gap-1.5 font-bold text-amber-900">
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>2-Step PIN రిజిస్ట్రేషన్ అవసరం (ఫోన్ స్థితి EXPIRED):</span>
                          </div>
                          <p className="text-[11px] text-amber-800 leading-relaxed">
                            వాట్సాప్ లో ఇన్కమింగ్ మెసేజ్‌లు మరియు ఆటో-రిప్లైస్ పనిచేయాలంటే 6-అంకెల PIN రిజిస్టర్ అవ్వాలి. 6-అంకెల PIN ఎంటర్ చేసి క్రింద బటన్ క్లిక్ చేయండి.
                          </p>
                          <div className="flex items-center gap-2 pt-0.5">
                            <input
                              type="password"
                              maxLength={6}
                              value={registerPin}
                              onChange={(e) => setRegisterPin(e.target.value.replace(/\D/g, ''))}
                              placeholder="123456"
                              className="w-32 bg-white border border-amber-300 rounded-lg px-2.5 py-1 text-xs font-mono tracking-widest text-slate-900 focus:outline-none focus:border-amber-500"
                            />
                            <button
                              type="button"
                              onClick={handleRegisterPhone}
                              disabled={registeringPhone}
                              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
                            >
                              {registeringPhone ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                              <span>{registeringPhone ? 'యాక్టివేట్ అవుతోంది...' : 'Activate & Register Phone'}</span>
                            </button>
                          </div>
                          {registerMsg && (
                            <div className={`p-2 rounded text-[11px] font-medium ${registerMsg.ok ? 'bg-emerald-100 text-emerald-900' : 'bg-red-100 text-red-900'}`}>
                              {registerMsg.message}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-red-700 space-y-1">
                      <div><strong>ఎర్రర్:</strong> {diagnosticResult.metaPhoneApi.error}</div>
                      {diagnosticResult.metaPhoneApi.hint && (
                        <div className="bg-red-100 p-2 rounded text-[10px] text-red-900 font-medium">
                          💡 <strong>పరిష్కారం:</strong> {diagnosticResult.metaPhoneApi.hint}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Optional WABA Card */}
              {diagnosticResult.metaWabaApi && (
                <div className={`p-3 rounded-xl border ${diagnosticResult.metaWabaApi.ok ? 'bg-slate-50 border-slate-200' : 'bg-amber-50 border-amber-200'} text-xs flex items-center justify-between`}>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-slate-600" />
                    <span className="font-semibold text-slate-700">
                      WABA Account: {diagnosticResult.metaWabaApi.details?.name || 'Verified'}
                    </span>
                    {diagnosticResult.metaWabaApi.details?.wabaSubscribed && (
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-600" />
                        Webhooks Subscribed
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    ID: {diagnosticResult.metaWabaApi.details?.wabaId} ({diagnosticResult.metaWabaApi.details?.currency})
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Testing Reminder Card */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1 text-slate-700">
            <div className="font-bold flex items-center gap-1.5 text-slate-900">
              <Info className="w-3.5 h-3.5 text-blue-600" />
              <span>టెస్ట్ చేసేటప్పుడు ముఖ్య గమనిక:</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              బిజినెస్ నంబర్ (9494348175) నుండి అదే నంబర్‌కు మెసేజ్ పంపితే వాట్సాప్ డెలివరీ చేయదు. రిప్లైని టెస్ట్ చేయడానికి మీ <strong>వ్యక్తిగత మొబైల్ లేదా స్నేహితుని ఫోన్ నుండి</strong> 9494348175 కు <strong>&apos;Hi&apos;</strong> లేదా <strong>&apos;Menu&apos;</strong> అని పంపండి.
            </p>
          </div>

          {/* Send Live Test Ping to a Phone Number */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5 text-emerald-600" />
              లైవ్ టెస్ట్ WhatsApp మెసేజ్ పంపండి (Live Test Ping)
            </h4>
            <div className="flex flex-col sm:flex-row items-center gap-2">
              <input
                type="tel"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="మీ 10-అంకెల WhatsApp నంబర్ (e.g. 9441348175)"
                className="w-full sm:flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={handleSendTestMessage}
                disabled={sendingTestMsg}
                className="w-full sm:w-auto px-5 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                {sendingTestMsg ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{sendingTestMsg ? 'పంపుతోంది...' : 'Send Test WhatsApp'}</span>
              </button>
            </div>

            {testMsgStatus && (
              <div className={`p-3 rounded-xl border text-xs font-medium ${testMsgStatus.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                {testMsgStatus.message}
              </div>
            )}
          </div>
        </div>

        {/* 3. RECENT WHATSAPP ACTIVITY & LOGS MONITOR */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-sm text-slate-900">ఇటీవలి WhatsApp సందేశాలు &amp; వెబ్‌హుక్ లాగ్‌లు</h3>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/admin/inbox"
                className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1.5 cursor-pointer bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span>ఓపెన్ లైవ్ ఇన్‌బాక్స్ (Inbox)</span>
              </Link>
              <button
                type="button"
                onClick={fetchSettings}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Logs</span>
              </button>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            మీరు వాట్సాప్ లో మెసేజ్ పంపినప్పుడు మన సర్వర్‌కు చేరిందా లేదా, దానికి రిప్లై ఎలా వెళ్ళింది అనేది ఇక్కడ లైవ్‌గా చూడవచ్చు.
          </p>

          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
              ఇంకా ఎలాంటి WhatsApp సందేశాలు నమోదు కాలేదు. టెస్ట్ చేయడానికి మీ వాట్సాప్ నుండి &apos;Hi&apos; అని మెసేజ్ చేయండి.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
              {recentActivity.map((msg) => (
                <div key={msg.id} className="p-3 bg-white hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${msg.direction === 'inbound' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {msg.direction === 'inbound' ? '📥 ఇన్కమింగ్' : '📤 అవుట్గోయింగ్ రిప్లై'}
                      </span>
                      <span className="font-mono text-slate-700 font-semibold">{msg.phone}</span>
                      {msg.contactName && <span className="text-slate-500 text-[11px]">({msg.contactName})</span>}
                    </div>
                    <p className="text-slate-800 line-clamp-2 font-sans text-[11px] bg-slate-50 p-1.5 rounded border border-slate-100">
                      {msg.messageText || '(మీడియా లేదా ఇంటరాక్టివ్ బటన్)'}
                    </p>
                    {msg.errorDetails && (
                      <p className="text-red-600 text-[10px] font-medium">
                        ⚠️ ఎర్రర్: {msg.errorDetails}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${msg.status === 'sent' || msg.status === 'delivered' || msg.status === 'read' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : msg.status === 'received' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                      {msg.status}
                    </span>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. META PORTAL SETUP STEP-BY-STEP CHECKLIST */}
        <div className="p-5 bg-blue-50/80 border border-blue-200 rounded-2xl space-y-3 text-xs text-blue-900 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-blue-950 text-sm">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Meta Developer Portal లో మెసేజ్ రిప్లై రావడానికి ముఖ్యమైన 4 సెట్టింగ్‌లు:</span>
          </div>
          <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed text-blue-800">
            <li>
              <strong>1. Callback URL:</strong> Meta Developer Console ➔ <strong>WhatsApp ➔ Configuration ➔ Webhook</strong> లో <strong>Edit</strong> క్లిక్ చేసి <code className="bg-blue-100 px-1 py-0.5 rounded text-blue-950 font-mono">{liveWebhook}</code> ను పేస్ట్ చేయండి.
            </li>
            <li>
              <strong>2. Verify Token:</strong> <code className="bg-blue-100 px-1 py-0.5 rounded text-blue-950 font-mono">{verifyToken || 'choutuppal_verify_token'}</code> ఇచ్చి <strong>Verify and Save</strong> క్లిక్ చేయండి.
            </li>
            <li>
              <strong>3. Webhook Fields (అత్యంత ముఖ్యం):</strong> Webhook దగ్గర ఉన్న <strong>Manage Webhook fields</strong> క్లిక్ చేసి <strong><code className="bg-emerald-100 text-emerald-900 px-1.5 py-0.5 rounded font-bold font-mono">messages</code></strong> బాక్స్‌ను తప్పనిసరిగా సబ్‌స్క్రైబ్ (Subscribe) చేయాలి. ఇది చేయకపోతే యూజర్లు పంపే మెసేజ్‌లు సర్వర్‌కు చేరవు.
            </li>
            <li>
              <strong>4. Test Phone Number అయితే (Sandbox):</strong> మీరు Meta ఇచ్చిన Test Phone Number వాడుతుంటే, Meta Developer Console ➔ WhatsApp ➔ API Setup లో <strong>&apos;To Phone Numbers&apos;</strong> లో మీ మొబైల్ నంబర్‌ను యాడ్ చేసి OTP వెరిఫై చేయాలి.
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}
