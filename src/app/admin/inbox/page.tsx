'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  MessageSquare,
  Send,
  Phone,
  CheckCheck,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  Info,
  X,
  User,
  UserPlus,
  Briefcase,
  ArrowLeft,
  FileText,
  Smile,
  Paperclip,
  MoreVertical,
  MessageSquarePlus,
  ExternalLink,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import { WhatsAppMessage, ConversationSummary } from '@/lib/types'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/hooks/use-debounce'

type FilterTab = 'all' | 'unread' | 'assigned' | 'leads'

const QUICK_EMOJIS = ['👍', '👋', '🙏', '✅', '📍', '📞', '🏠', '₹', '🔥', '😊']
const STAFF_PRESETS = ['Ramesh - Sales', 'Suresh - Support', 'Kiran - Real Estate', 'Admin Desk']

// Subtle inline SVG doodle pattern for authentic WhatsApp wallpaper feel
const WHATSAPP_BG_STYLE: React.CSSProperties = {
  backgroundColor: '#efeae2',
  backgroundImage: `url("data:image/svg+xml,%3Csvg width='120' height='120' viewBox='0 0 120 120' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23d1c7b8' fill-opacity='0.34'%3E%3Ccircle cx='22' cy='22' r='4'/%3E%3Cpath d='M75 18h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H79l-4 4v-4a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z'/%3E%3Cpath d='M25 78l4 8 9 1-6 6 2 9-9-4-9 4 2-9-6-6 9-1z'/%3E%3Crect x='76' y='74' width='16' height='12' rx='4'/%3E%3C/g%3E%3C/svg%3E")`,
}

const AVATAR_TONES = [
  'bg-emerald-600 text-white',
  'bg-teal-600 text-white',
  'bg-sky-600 text-white',
  'bg-indigo-600 text-white',
  'bg-amber-600 text-white',
  'bg-rose-600 text-white',
]

function getAvatarTone(key: string) {
  let hash = 0
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length]
}

function formatChatListTime(iso?: string, isMounted?: boolean): string {
  if (!isMounted || !iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  const isToday =
    d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  if (isToday) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear()
  if (isYesterday) return 'Yesterday'
  return d.toLocaleDateString([], { day: '2-digit', month: '2-digit' })
}

function formatDateDivider(iso?: string): string {
  if (!iso) return 'Recent'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Recent'
  const now = new Date()
  const isToday =
    d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  if (isToday) return 'Today'
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const isYesterday =
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear()
  if (isYesterday) return 'Yesterday'
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function SharedInboxPage() {
  const pathname = usePathname()
  const basePrefix = pathname?.startsWith('/crm') ? '/crm' : '/admin'

  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [activePhone, setActivePhone] = useState<string | null>(null)
  const [activeContactName, setActiveContactName] = useState<string>('')
  const [activeTerritoryId, setActiveTerritoryId] = useState<string>('')
  const [assignedStaff, setAssignedStaff] = useState<string>('')
  const [assigning, setAssigning] = useState(false)
  const [messages, setMessages] = useState<WhatsAppMessage[]>([])

  const [loadingConversations, setLoadingConversations] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [providerNotice, setProviderNotice] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const debouncedSearch = useDebounce(searchQuery, 200)
  const [showMobileSearch, setShowMobileSearch] = useState(false)
  const [filterTab, setFilterTab] = useState<FilterTab>('all')
  const [inputText, setInputText] = useState('')
  const [attachImageUrl, setAttachImageUrl] = useState('')
  const [showAttachInput, setShowAttachInput] = useState(false)
  const [showEmojiBar, setShowEmojiBar] = useState(false)
  const [showTemplatePicker, setShowTemplatePicker] = useState(false)
  const [quickTemplates, setQuickTemplates] = useState<Array<{ id: string; name: string; body: string }>>([])

  const [showAssignMenu, setShowAssignMenu] = useState(false)
  const [customStaffInput, setCustomStaffInput] = useState('')
  const [showChatMenu, setShowChatMenu] = useState(false)
  const [showNewChatModal, setShowNewChatModal] = useState(false)
  const [newChatPhone, setNewChatPhone] = useState('')
  const [newChatName, setNewChatName] = useState('')
  const [isMounted, setIsMounted] = useState(false)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    chatEndRef.current?.scrollIntoView({ behavior })
  }

  const loadQuickTemplates = async () => {
    setShowTemplatePicker((v) => !v)
    setShowEmojiBar(false)
    if (quickTemplates.length > 0) return
    try {
      const res = await fetch('/api/crm/templates')
      const data = await res.json()
      if (data.success && Array.isArray(data.templates)) {
        setQuickTemplates(data.templates)
      }
    } catch {
      // ignore
    }
  }

  // 1. Load conversations list
  const fetchConversations = async (autoSelectDesktopFirst = false, silent = false) => {
    try {
      if (!silent) setLoadingConversations(true)
      const res = await fetch('/api/admin/inbox')
      const data = await res.json()

      if (data.success) {
        const convs: ConversationSummary[] = data.conversations || []
        setConversations(convs)

        // Only auto-select first chat on desktop viewports so mobile opens cleanly on WhatsApp chat list
        const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768
        if (autoSelectDesktopFirst && isDesktop && convs.length > 0 && !activePhone) {
          selectConversation(convs[0].phone, convs[0].contactName, convs[0].territoryId)
        }
      } else if (!silent) {
        setError(data.error || 'Failed to load inbox conversations')
      }
    } catch (err: any) {
      if (!silent) setError(err.message || 'Network error fetching conversations')
    } finally {
      if (!silent) setLoadingConversations(false)
    }
  }

  // 2. Load messages for active phone
  const fetchMessagesForPhone = async (phone: string, silent = false) => {
    try {
      if (!silent) setLoadingMessages(true)
      const res = await fetch(`/api/admin/inbox?phone=${encodeURIComponent(phone)}`)
      const data = await res.json()

      if (data.success) {
        const msgs = data.messages || []
        setMessages(msgs)
        setActiveContactName(data.contactName || `Customer (${phone})`)
        setActiveTerritoryId(data.territoryId || '')

        const latestAssigned = msgs.slice().reverse().find((m: any) => m.assignedStaffName)?.assignedStaffName || ''
        setAssignedStaff(latestAssigned)

        if (!silent) {
          fetch('/api/admin/inbox', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'mark_read', phone }),
          })
            .then(() => {
              setConversations((prev) =>
                prev.map((c) => (c.phone === phone ? { ...c, unreadCount: 0 } : c))
              )
            })
            .catch(() => {})
          setTimeout(() => scrollToBottom('auto'), 80)
        }
      } else if (!silent) {
        setError(data.error || 'Failed to load conversation history')
      }
    } catch (err: any) {
      if (!silent) setError(err.message || 'Network error fetching message history')
    } finally {
      if (!silent) setLoadingMessages(false)
    }
  }

  useEffect(() => {
    const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
    const paramPhone = searchParams?.get('phone')
    if (paramPhone) {
      const clean = paramPhone.replace(/\D/g, '')
      if (clean) {
        setActivePhone(clean)
        setActiveContactName(`Customer (${clean})`)
        fetchMessagesForPhone(clean)
        fetchConversations(false)
        return
      }
    }
    fetchConversations(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Background live auto-sync every 8 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchConversations(false, true)
      if (activePhone) {
        fetchMessagesForPhone(activePhone, true)
      }
    }, 8000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePhone])

  const selectConversation = (phone: string, name: string, territoryId: string) => {
    setActivePhone(phone)
    setActiveContactName(name)
    setActiveTerritoryId(territoryId)
    setProviderNotice(null)
    setShowAssignMenu(false)
    setShowChatMenu(false)
    setShowTemplatePicker(false)
    setShowEmojiBar(false)
    fetchMessagesForPhone(phone)
  }

  const handleAssignStaff = async (staffNameRaw: string) => {
    if (!activePhone) return
    const trimmed = staffNameRaw.trim()
    if (!trimmed) return

    try {
      setAssigning(true)
      const res = await fetch('/api/admin/inbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'assign',
          phone: activePhone,
          staffId: `stf_${Date.now()}`,
          staffName: trimmed,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setAssignedStaff(trimmed)
        setShowAssignMenu(false)
        setCustomStaffInput('')
        toast.success(`Assigned chat to ${trimmed}`)
        fetchConversations(false, true)
        fetchMessagesForPhone(activePhone, true)
      } else {
        toast.error(data.error || 'Failed to assign staff')
      }
    } catch (err: any) {
      toast.error(err.message || 'Error assigning staff')
    } finally {
      setAssigning(false)
    }
  }

  const handleStartNewChat = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = newChatPhone.replace(/\D/g, '')
    if (clean.length < 10) {
      toast.error('Please enter a valid 10-digit WhatsApp number')
      return
    }
    const normalized = clean.length === 10 ? `91${clean}` : clean
    const displayName = newChatName.trim() || `Customer (${normalized})`
    setShowNewChatModal(false)
    setNewChatPhone('')
    setNewChatName('')
    selectConversation(normalized, displayName, 'territory_choutuppal')
    setTimeout(() => inputRef.current?.focus(), 150)
  }

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputText.trim() || sending || !activePhone) return

    const messageText = inputText.trim()
    const imageUrl = attachImageUrl.trim() || undefined
    setSending(true)
    setError(null)
    setProviderNotice(null)

    try {
      const res = await fetch('/api/admin/inbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          phone: activePhone,
          messageText,
          imageUrl,
        }),
      })

      const data = await res.json()

      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message])
        setInputText('')
        setAttachImageUrl('')
        setShowAttachInput(false)
        setShowEmojiBar(false)
        setTimeout(() => scrollToBottom('smooth'), 60)

        if (!data.providerDelivered) {
          setProviderNotice(
            data.notice || 'Saved locally in CRM Inbox (Meta WhatsApp Cloud credentials not active yet)'
          )
        }

        fetchConversations(false, true)
      } else {
        setError(data.error || 'Failed to dispatch reply')
      }
    } catch (err: any) {
      setError(err.message || 'Network error sending reply')
    } finally {
      setSending(false)
    }
  }

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  )

  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (!c) return false
      if (filterTab === 'unread' && (c.unreadCount || 0) === 0) return false
      if (filterTab === 'assigned' && !c.assignedStaffName) return false
      if (filterTab === 'leads' && (c.totalMessages || 0) > 1) return false

      if (!debouncedSearch.trim()) return true
      const q = debouncedSearch.toLowerCase()
      const name = (c.contactName || '').toLowerCase()
      const phone = c.phone || ''
      const lastMsg = (c.lastMessage || '').toLowerCase()
      return name.includes(q) || phone.includes(q) || lastMsg.includes(q)
    })
  }, [conversations, filterTab, debouncedSearch])

  // Group messages by day for sticky date divider pills
  const groupedMessages = useMemo(() => {
    const groups: Array<{ dateLabel: string; items: WhatsAppMessage[] }> = []
    for (const msg of messages) {
      const label = formatDateDivider(msg.createdAt)
      const lastGroup = groups[groups.length - 1]
      if (!lastGroup || lastGroup.dateLabel !== label) {
        groups.push({ dateLabel: label, items: [msg] })
      } else {
        lastGroup.items.push(msg)
      }
    }
    return groups
  }, [messages])

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-[#f0f2f5] md:p-3">
      {/* Error Toast Bar */}
      {error && (
        <div className="m-2 md:mb-2 bg-red-50 border border-red-200 text-red-800 text-xs p-2.5 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-600 hover:text-red-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main WhatsApp App Container */}
      <div className="max-w-7xl mx-auto w-full flex-1 bg-white md:border md:border-slate-200/90 md:rounded-2xl overflow-hidden shadow-md grid grid-cols-1 md:grid-cols-12 md:h-[calc(100vh-24px)]">
        {/* ================================================================ */}
        {/* LEFT PANE: WHATSAPP CHATS LIST                                   */}
        {/* ================================================================ */}
        <div
          className={cn(
            'md:col-span-4 md:border-r border-slate-200 flex flex-col bg-white min-h-[calc(100dvh-64px)] md:min-h-0 md:h-full',
            activePhone ? 'hidden md:flex' : 'flex'
          )}
        >
          {/* WhatsApp Top Bar */}
          <div className="bg-[#008069] text-white px-4 py-3 flex items-center justify-between shadow-sm shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-extrabold tracking-tight leading-tight truncate">
                  WhatsApp CRM
                </h1>
                <p className="text-[10px] text-emerald-100 leading-none mt-0.5">
                  {conversations.length} chats{unreadTotal > 0 ? ` • ${unreadTotal} unread` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowMobileSearch((v) => !v)}
                className="p-2 rounded-full hover:bg-white/15 transition"
                title="Search chats"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowNewChatModal(true)}
                className="p-2 rounded-full hover:bg-white/15 transition"
                title="Start New WhatsApp Chat"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => fetchConversations(false)}
                className="p-2 rounded-full hover:bg-white/15 transition"
                title="Refresh chats"
              >
                <RefreshCw className={`w-4 h-4 ${loadingConversations ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Search Bar (always visible on desktop, toggleable or always helpful on mobile) */}
          <div className={cn('px-3 py-2 bg-white border-b border-slate-100 space-y-2', showMobileSearch ? 'block' : 'hidden md:block')}>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, phone or message..."
                className="w-full bg-[#f0f2f5] rounded-full pl-9 pr-8 py-1.5 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* WhatsApp Filter Chips */}
          <div className="px-3 py-2 bg-white border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'unread', label: unreadTotal > 0 ? `Unread (${unreadTotal})` : 'Unread' },
                { id: 'assigned', label: 'Assigned' },
                { id: 'leads', label: 'New Leads' },
              ] as Array<{ id: FilterTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={cn(
                  'px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors',
                  filterTab === tab.id
                    ? 'bg-[#d9fdd3] text-[#008069]'
                    : 'bg-[#f0f2f5] text-slate-600 hover:bg-slate-200/80'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Conversation Rows */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 bg-white">
            {loadingConversations ? (
              <div className="p-10 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-[#008069]" />
                <span>Syncing WhatsApp chats...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-10 text-center text-slate-500 text-xs space-y-2">
                <MessageSquare className="w-10 h-10 mx-auto text-[#008069]/30" />
                <p className="font-bold text-slate-800">No conversations match</p>
                <p className="text-[11px] text-slate-500">
                  Tap the <strong>New Chat</strong> icon above or switch filter tabs.
                </p>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isSelected = activePhone === c.phone
                const initial = (c.contactName || c.phone || 'C')[0]?.toUpperCase() || 'C'
                const hasUnread = (c.unreadCount || 0) > 0

                return (
                  <button
                    key={c.phone}
                    type="button"
                    onClick={() => selectConversation(c.phone, c.contactName, c.territoryId)}
                    className={cn(
                      'w-full text-left px-3.5 py-3 transition-colors flex items-center gap-3',
                      isSelected ? 'bg-[#f0f2f5]' : 'hover:bg-slate-50 active:bg-slate-100'
                    )}
                  >
                    <div
                      className={cn(
                        'w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm shrink-0 shadow-sm relative',
                        getAvatarTone(c.phone || c.contactName || '')
                      )}
                    >
                      {initial}
                      {hasUnread && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#25D366] border-2 border-white" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h5 className="font-bold text-[13px] text-[#111b21] truncate">
                          {c.contactName || c.phone}
                        </h5>
                        <span
                          className={cn(
                            'text-[11px] shrink-0',
                            hasUnread ? 'text-[#00a884] font-bold' : 'text-[#667781]'
                          )}
                          suppressHydrationWarning
                        >
                          {formatChatListTime(c.lastMessageAt, isMounted)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[12px] text-[#667781] truncate flex items-center gap-1">
                          {c.lastDirection === 'outbound' && (
                            <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb] shrink-0" />
                          )}
                          <span className={cn('truncate', hasUnread && 'text-slate-800 font-semibold')}>
                            {c.lastMessage}
                          </span>
                        </p>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {c.assignedStaffName && (
                            <span className="hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {c.assignedStaffName.split(' ')[0]}
                            </span>
                          )}
                          {hasUnread && (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-white text-[10px] font-extrabold flex items-center justify-center">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>

          {/* Floating Mobile New Chat FAB (just like WhatsApp Android!) */}
          <button
            type="button"
            onClick={() => setShowNewChatModal(true)}
            aria-label="New WhatsApp chat"
            className="md:hidden fixed bottom-20 right-4 z-30 w-13 h-13 p-3.5 rounded-2xl bg-[#00a884] hover:bg-[#008069] text-white shadow-xl flex items-center justify-center active:scale-95 transition"
          >
            <MessageSquarePlus className="w-6 h-6" />
          </button>
        </div>

        {/* ================================================================ */}
        {/* RIGHT PANE: WHATSAPP ACTIVE CHAT THREAD                          */}
        {/* Mobile: Edge-to-edge full-screen (`fixed inset-0 z-50`)         */}
        {/* ================================================================ */}
        <div
          className={cn(
            'md:col-span-8 flex flex-col md:h-full',
            activePhone
              ? 'fixed inset-0 z-50 md:static md:z-auto flex h-[100dvh] md:h-full bg-[#efeae2]'
              : 'hidden md:flex bg-[#f0f2f5]'
          )}
        >
          {activePhone ? (
            <>
              {/* WhatsApp Chat Top Header */}
              <div className="bg-[#008069] text-white md:bg-[#f0f2f5] md:text-[#111b21] md:border-b md:border-slate-200 px-2.5 sm:px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 relative">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActivePhone(null)}
                    className="md:hidden p-1.5 rounded-full hover:bg-white/15 active:bg-white/25 transition"
                    title="Back to chats"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div
                    className={cn(
                      'w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 shadow-sm',
                      getAvatarTone(activePhone)
                    )}
                  >
                    {(activeContactName || activePhone || 'C')[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-bold text-sm leading-tight truncate">{activeContactName}</h4>
                      {assignedStaff && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 md:bg-emerald-100 md:text-emerald-800">
                          {assignedStaff}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] opacity-85 md:text-[#667781] truncate font-mono">
                      +{activePhone}
                      {activeTerritoryId
                        ? ` • ${String(activeTerritoryId).replace('territory_', '').replace(/_/g, ' ')}`
                        : ''}
                    </p>
                  </div>
                </div>

                {/* Chat Header Action Icons */}
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={`tel:+${activePhone.length === 10 ? '91' + activePhone : activePhone}`}
                    className="p-2 rounded-full hover:bg-white/15 md:hover:bg-slate-200/70 transition"
                    title="Call customer"
                  >
                    <Phone className="w-4 h-4" />
                  </a>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAssignMenu((v) => !v)
                        setShowChatMenu(false)
                      }}
                      className="p-2 rounded-full hover:bg-white/15 md:hover:bg-slate-200/70 transition"
                      title="Assign staff"
                    >
                      <UserPlus className="w-4 h-4" />
                    </button>

                    {showAssignMenu && (
                      <div className="absolute right-0 top-11 z-50 w-64 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-3 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-800">Assign Chat to Staff</span>
                          <button type="button" onClick={() => setShowAssignMenu(false)}>
                            <X className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                        </div>
                        <div className="space-y-1">
                          {STAFF_PRESETS.map((staff) => (
                            <button
                              key={staff}
                              type="button"
                              disabled={assigning}
                              onClick={() => handleAssignStaff(staff)}
                              className={cn(
                                'w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between transition',
                                assignedStaff === staff
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'hover:bg-slate-100 text-slate-700'
                              )}
                            >
                              <span>{staff}</span>
                              {assignedStaff === staff && <Check className="w-3.5 h-3.5" />}
                            </button>
                          ))}
                        </div>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault()
                            handleAssignStaff(customStaffInput)
                          }}
                          className="flex gap-1.5 pt-1 border-t border-slate-100"
                        >
                          <input
                            type="text"
                            value={customStaffInput}
                            onChange={(e) => setCustomStaffInput(e.target.value)}
                            placeholder="Custom staff name..."
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs outline-none focus:border-emerald-600"
                          />
                          <button
                            type="submit"
                            disabled={assigning || !customStaffInput.trim()}
                            className="px-2.5 py-1 rounded-lg bg-[#008069] text-white text-xs font-bold disabled:opacity-50"
                          >
                            Set
                          </button>
                        </form>
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setShowChatMenu((v) => !v)
                        setShowAssignMenu(false)
                      }}
                      className="p-2 rounded-full hover:bg-white/15 md:hover:bg-slate-200/70 transition"
                      title="Chat options"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {showChatMenu && (
                      <div className="absolute right-0 top-11 z-50 w-52 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 py-1.5 text-xs">
                        <Link
                          href={`${basePrefix}/contacts?search=${encodeURIComponent(activePhone)}`}
                          className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 font-semibold"
                        >
                          <User className="w-3.5 h-3.5 text-emerald-600" />
                          View CRM Contact
                        </Link>
                        <Link
                          href={`${basePrefix}/pipelines?search=${encodeURIComponent(activePhone)}`}
                          className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 font-semibold"
                        >
                          <Briefcase className="w-3.5 h-3.5 text-amber-600" />
                          Sales Deals Pipeline
                        </Link>
                        <a
                          href={`https://wa.me/${activePhone.length === 10 ? '91' + activePhone : activePhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-green-600" />
                          Open Official WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setShowChatMenu(false)
                            fetchMessagesForPhone(activePhone)
                          }}
                          className="w-full text-left flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-50 font-semibold"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                          Refresh Messages
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Provider Sandbox Notice */}
              {providerNotice && (
                <div className="bg-amber-50 border-b border-amber-200 text-amber-950 text-[11px] px-3 py-1.5 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="truncate">{providerNotice}</span>
                  </div>
                  <button onClick={() => setProviderNotice(null)} className="text-amber-700 hover:text-amber-950 ml-2">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* WhatsApp Doodle Chat Canvas */}
              <div style={WHATSAPP_BG_STYLE} className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 space-y-3">
                {loadingMessages ? (
                  <div className="p-12 text-center text-slate-600 text-xs flex flex-col items-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-[#008069]" />
                    <span>Loading messages...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="mx-auto max-w-xs bg-[#ffeecd] border border-amber-200/80 text-[#54656f] rounded-xl p-3 text-center text-[11px] shadow-sm mt-6">
                    <p className="font-bold text-[#111b21] mb-0.5">Start WhatsApp Conversation</p>
                    <p>Send a message or template below to reach +{activePhone}.</p>
                  </div>
                ) : (
                  groupedMessages.map((group) => (
                    <div key={group.dateLabel} className="space-y-2">
                      {/* Centered Date Divider */}
                      <div className="flex justify-center my-2">
                        <span className="bg-white/95 text-[#54656f] text-[10px] font-bold uppercase tracking-wide px-3 py-1 rounded-lg shadow-sm border border-black/5">
                          {group.dateLabel}
                        </span>
                      </div>

                      {group.items.map((m) => {
                        const isOut = m.direction === 'outbound'
                        return (
                          <div key={m.id} className={cn('flex', isOut ? 'justify-end' : 'justify-start')}>
                            <div
                              className={cn(
                                'relative max-w-[84%] sm:max-w-[72%] px-3 py-2 text-[13px] shadow-sm break-words',
                                isOut
                                  ? 'bg-[#d9fdd3] text-[#111b21] rounded-xl rounded-tr-none'
                                  : 'bg-white text-[#111b21] rounded-xl rounded-tl-none'
                              )}
                            >
                              {m.imageUrl && (
                                <div className="mb-1.5 rounded-lg overflow-hidden max-h-56 bg-slate-100 border border-black/10">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={m.imageUrl}
                                    alt="Attachment"
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <p className="whitespace-pre-wrap leading-snug">{m.messageText}</p>
                              <div className="flex items-center justify-end gap-1 mt-1 -mb-0.5 text-[10px] text-[#667781]">
                                <span suppressHydrationWarning>
                                  {isMounted && m.createdAt && !Number.isNaN(new Date(m.createdAt).getTime())
                                    ? new Date(m.createdAt).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : ''}
                                </span>
                                {isOut && (
                                  <CheckCheck
                                    className={cn(
                                      'w-3.5 h-3.5',
                                      m.status === 'read' ? 'text-[#53bdeb]' : 'text-[#8696a0]'
                                    )}
                                  />
                                )}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ))
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Optional Drawers above Composer (Templates / Emoji / Photo URL) */}
              {showTemplatePicker && (
                <div className="bg-white border-t border-slate-200 p-2.5 max-h-48 overflow-y-auto space-y-1.5 shrink-0">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#008069] px-1">
                    <span>Quick WhatsApp Templates</span>
                    <button type="button" onClick={() => setShowTemplatePicker(false)}>
                      <X className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  </div>
                  {quickTemplates.length === 0 ? (
                    <p className="text-[11px] text-slate-400 px-1">Loading templates...</p>
                  ) : (
                    quickTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setInputText(
                            tpl.body
                              .replace(/\{\{name\}\}/g, activeContactName || 'Friend')
                              .replace(/\{\{business\}\}/g, 'Choutuppal App')
                          )
                          setShowTemplatePicker(false)
                          inputRef.current?.focus()
                        }}
                        className="w-full text-left p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 text-xs transition"
                      >
                        <p className="font-bold text-slate-900 truncate">{tpl.name}</p>
                        <p className="text-[11px] text-slate-500 line-clamp-1">{tpl.body}</p>
                      </button>
                    ))
                  )}
                </div>
              )}

              {showEmojiBar && (
                <div className="bg-white border-t border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        setInputText((prev) => prev + em)
                        inputRef.current?.focus()
                      }}
                      className="text-lg hover:scale-125 transition p-1"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}

              {showAttachInput && (
                <div className="bg-white border-t border-slate-200 px-3 py-2 flex items-center gap-2 shrink-0">
                  <input
                    type="url"
                    value={attachImageUrl}
                    onChange={(e) => setAttachImageUrl(e.target.value)}
                    placeholder="Paste public photo URL (https://...) to send card"
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs outline-none focus:border-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setAttachImageUrl('')
                      setShowAttachInput(false)
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* WhatsApp Bottom Message Composer */}
              <form
                onSubmit={handleSendReply}
                className="bg-[#f0f2f5] px-2.5 sm:px-3 py-2 flex items-center gap-2 shrink-0"
                style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
              >
                <div className="flex-1 bg-white rounded-full px-2.5 py-1.5 shadow-sm border border-slate-200/70 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEmojiBar((v) => !v)
                      setShowTemplatePicker(false)
                    }}
                    title="Quick Emojis"
                    className="p-1.5 text-[#54656f] hover:text-[#008069] rounded-full transition"
                  >
                    <Smile className="w-5 h-5" />
                  </button>

                  <input
                    ref={inputRef}
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    disabled={sending}
                    placeholder="Message"
                    className="flex-1 bg-transparent text-[#111b21] text-[13px] px-1 py-1 outline-none placeholder:text-[#667781] disabled:opacity-50"
                  />

                  <button
                    type="button"
                    onClick={loadQuickTemplates}
                    title="Quick Reply Templates"
                    className={cn(
                      'p-1.5 rounded-full transition',
                      showTemplatePicker ? 'text-[#008069] bg-emerald-50' : 'text-[#54656f] hover:text-[#008069]'
                    )}
                  >
                    <FileText className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAttachInput((v) => !v)}
                    title="Attach Photo URL"
                    className={cn(
                      'p-1.5 rounded-full transition',
                      showAttachInput || attachImageUrl
                        ? 'text-[#008069] bg-emerald-50'
                        : 'text-[#54656f] hover:text-[#008069]'
                    )}
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={sending || !inputText.trim()}
                  className="w-11 h-11 rounded-full bg-[#00a884] hover:bg-[#008f72] disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-md flex items-center justify-center shrink-0 active:scale-95 transition"
                  title="Send WhatsApp Message"
                >
                  {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[#667781] bg-[#f0f2f5]">
              <div className="w-20 h-20 rounded-full bg-[#d9fdd3] flex items-center justify-center mb-4 shadow-sm">
                <MessageSquare className="w-10 h-10 text-[#008069]" />
              </div>
              <h4 className="text-lg font-bold text-[#111b21]">Choutuppal WhatsApp CRM</h4>
              <p className="text-xs text-[#667781] max-w-sm mt-1.5 leading-relaxed">
                Select any customer chat from the left list or start a new WhatsApp conversation to view history and reply live.
              </p>
              <button
                type="button"
                onClick={() => setShowNewChatModal(true)}
                className="mt-5 px-4 py-2 rounded-full bg-[#00a884] hover:bg-[#008f72] text-white text-xs font-bold shadow-sm inline-flex items-center gap-2"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Start New Chat
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNewChatModal(false)
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleStartNewChat}
            className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#00a884] text-white grid place-items-center">
                  <MessageSquarePlus className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-black text-slate-900">New WhatsApp Chat</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={newChatPhone}
                  onChange={(e) => setNewChatPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#008069]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Customer Name (optional)
                </label>
                <input
                  type="text"
                  value={newChatName}
                  onChange={(e) => setNewChatName(e.target.value)}
                  placeholder="e.g. Srinivas Reddy"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#008069]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowNewChatModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#00a884] hover:bg-[#008f72] text-white text-xs font-bold shadow-sm"
              >
                Open Chat
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
