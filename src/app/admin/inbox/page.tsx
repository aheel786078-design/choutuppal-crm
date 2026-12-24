'use client'

import React, { useState, useEffect, useRef } from 'react'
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
  ShieldCheck,
  UserPlus,
  Briefcase,
  ExternalLink,
  ArrowLeft,
  FileText,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import { WhatsAppMessage, ConversationSummary } from '@/lib/types'
import { cn } from '@/lib/utils'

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
  const [inputText, setInputText] = useState('')
  const [isMounted, setIsMounted] = useState(false)
  const [showTemplatePicker, setShowTemplatePicker] = useState(false)
  const [quickTemplates, setQuickTemplates] = useState<Array<{ id: string; name: string; body: string }>>([])

  const loadQuickTemplates = async () => {
    setShowTemplatePicker((v) => !v)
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

  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // --------------------------------------------------------------------------
  // 1. LOAD CONVERSATIONS LIST
  // --------------------------------------------------------------------------
  const fetchConversations = async (autoSelectFirst = false) => {
    try {
      setLoadingConversations(true)
      setError(null)
      const res = await fetch('/api/admin/inbox')
      const data = await res.json()

      if (data.success) {
        const convs: ConversationSummary[] = data.conversations || []
        setConversations(convs)

        if (autoSelectFirst && convs.length > 0 && !activePhone) {
          selectConversation(convs[0].phone, convs[0].contactName, convs[0].territoryId)
        }
      } else {
        setError(data.error || 'Failed to load inbox conversations')
      }
    } catch (err: any) {
      setError(err.message || 'Network error fetching conversations')
    } finally {
      setLoadingConversations(false)
    }
  }

  // --------------------------------------------------------------------------
  // 2. LOAD MESSAGES FOR ACTIVE PHONE
  // --------------------------------------------------------------------------
  const fetchMessagesForPhone = async (phone: string) => {
    try {
      setLoadingMessages(true)
      setError(null)
      const res = await fetch(`/api/admin/inbox?phone=${encodeURIComponent(phone)}`)
      const data = await res.json()

      if (data.success) {
        const msgs = data.messages || []
        setMessages(msgs)
        setActiveContactName(data.contactName || `Customer (${phone})`)
        setActiveTerritoryId(data.territoryId || '')

        const latestAssigned = msgs.slice().reverse().find((m: any) => m.assignedStaffName)?.assignedStaffName || ''
        setAssignedStaff(latestAssigned)

        // Automatically mark unread messages as read
        fetch('/api/admin/inbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'mark_read', phone }),
        }).catch(() => {})

        setTimeout(scrollToBottom, 100)
      } else {
        setError(data.error || 'Failed to load conversation history')
      }
    } catch (err: any) {
      setError(err.message || 'Network error fetching message history')
    } finally {
      setLoadingMessages(false)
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
  }, [])

  const selectConversation = (phone: string, name: string, territoryId: string) => {
    setActivePhone(phone)
    setActiveContactName(name)
    setActiveTerritoryId(territoryId)
    setProviderNotice(null)
    fetchMessagesForPhone(phone)
  }

  const handleAssignStaff = async () => {
    if (!activePhone) return
    const staffName = prompt('Enter staff member name to assign (e.g. Ramesh - Sales & Support):', assignedStaff || '')
    if (staffName === null) return
    const trimmed = staffName.trim()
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
        fetchConversations(false)
        fetchMessagesForPhone(activePhone)
      } else {
        alert(data.error || 'Failed to assign staff')
      }
    } catch (err: any) {
      alert(err.message || 'Error assigning staff')
    } finally {
      setAssigning(false)
    }
  }

  // --------------------------------------------------------------------------
  // 3. SEND REPLY
  // --------------------------------------------------------------------------
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputText.trim() || sending || !activePhone) return

    const messageText = inputText.trim()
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
        }),
      })

      const data = await res.json()

      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message])
        setInputText('')
        setTimeout(scrollToBottom, 100)

        if (!data.providerDelivered) {
          setProviderNotice(
            data.notice || 'Message saved locally in CRM inbox (WhatsApp provider credentials not configured)'
          )
        }

        // Refresh conversation preview in list
        fetchConversations(false)
      } else {
        setError(data.error || 'Failed to dispatch reply')
      }
    } catch (err: any) {
      setError(err.message || 'Network error sending reply')
    } finally {
      setSending(false)
    }
  }

  // Filter conversations by search input with null safety
  const filteredConversations = conversations.filter((c) => {
    if (!c) return false
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    const name = (c.contactName || '').toLowerCase()
    const phone = (c.phone || '')
    const lastMsg = (c.lastMessage || '').toLowerCase()
    return name.includes(q) || phone.includes(q) || lastMsg.includes(q)
  })

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <div className={activePhone ? 'hidden md:block' : ''}>
        <AdminHeader
          title="Shared WhatsApp Team Inbox"
          subtitle="Manage live two-way customer conversations and send listing photo cards directly in chat"
        />
      </div>

      <div className={cn('max-w-7xl mx-auto w-full flex-1 flex flex-col', activePhone ? 'p-0 md:p-6' : 'p-2 sm:p-6')}>
        {/* Error Alert */}
        {error && (
          <div className="m-2 sm:m-0 sm:mb-4 bg-red-50 border border-red-200 text-red-800 text-xs p-3 rounded-xl flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-red-600 hover:text-red-900">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div
          className={cn(
            'bg-white border border-slate-200/80 overflow-hidden shadow-sm flex-1 grid grid-cols-1 md:grid-cols-12',
            activePhone
              ? 'h-[calc(100dvh-64px)] md:h-[calc(100vh-140px)] rounded-none md:rounded-3xl'
              : 'min-h-[520px] md:min-h-[620px] rounded-2xl md:rounded-3xl'
          )}
        >
          {/* -------------------------------------------------------------- */}
          {/* LEFT: CONVERSATION LIST (4 COLS on MD+, full-width mobile when no active phone) */}
          {/* -------------------------------------------------------------- */}
          <div
            className={cn(
              'md:col-span-4 border-r border-slate-200 flex flex-col bg-slate-50/60',
              activePhone ? 'hidden md:flex' : 'flex'
            )}
          >
            {/* Search Header */}
            <div className="p-3 border-b border-slate-200 bg-white flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search WhatsApp contacts..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                onClick={() => fetchConversations(false)}
                title="Refresh conversations"
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl transition shadow-sm"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingConversations ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Conversation Items */}
            <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
              {loadingConversations ? (
                <div className="p-8 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                  <span>Loading conversations...</span>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30 text-blue-600" />
                  <p className="font-semibold text-slate-800">No conversations found</p>
                  <p className="text-[11px] text-slate-500 mt-1">Inbound WhatsApp messages will appear here automatically.</p>
                </div>
              ) : (
                filteredConversations.map((c) => {
                  const isSelected = activePhone === c.phone
                  const initial = (c.contactName || c.phone || 'C')[0]?.toUpperCase() || 'C'

                  return (
                    <button
                      key={c.phone}
                      type="button"
                      onClick={() => selectConversation(c.phone, c.contactName, c.territoryId)}
                      className={`w-full text-left p-3 transition-colors flex items-center gap-3 ${
                        isSelected ? 'bg-blue-50/90 border-l-3 border-blue-600' : 'hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-700 to-blue-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <h5 className="font-semibold text-xs text-slate-900 truncate">{c.contactName || c.phone}</h5>
                          <span className="text-[10px] text-slate-500 font-mono" suppressHydrationWarning>
                            {isMounted && c.lastMessageAt && !isNaN(new Date(c.lastMessageAt).getTime())
                              ? new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              : ''}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-0.5">
                          <p className="text-[11px] text-slate-500 truncate pr-2">{c.lastMessage}</p>
                          {c.unreadCount > 0 && (
                            <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full shrink-0">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })
              )}
            </div>
          </div>

          {/* -------------------------------------------------------------- */}
          {/* RIGHT: ACTIVE CHAT THREAD (8 COLS on MD+, full-width mobile when active phone) */}
          {/* -------------------------------------------------------------- */}
          <div
            className={cn(
              'md:col-span-8 flex flex-col bg-[#f0f2f5] border-l border-slate-200',
              activePhone ? 'flex' : 'hidden md:flex'
            )}
          >
            {activePhone ? (
              <>
                {/* Chat Header */}
                <div className="p-3 bg-white border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    {/* Mobile Back Button */}
                    <button
                      type="button"
                      onClick={() => setActivePhone(null)}
                      className="md:hidden p-1.5 -ml-1 text-slate-600 hover:text-blue-700 rounded-lg hover:bg-slate-100 transition"
                      title="Back to conversations"
                    >
                      <ArrowLeft className="w-5 h-5 text-blue-700" />
                    </button>
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-700 to-blue-500 text-white flex items-center justify-center font-bold text-xs shadow-sm shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-900 leading-tight truncate">{activeContactName}</h4>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="text-[10px] text-blue-700 font-mono flex items-center gap-1 font-semibold">
                          <Phone className="w-2.5 h-2.5" />
                          {activePhone}
                        </span>
                        {activeTerritoryId && (
                          <span className="text-[9px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium border border-slate-200 capitalize">
                            {String(activeTerritoryId).replace('territory_', '').replace(/_/g, ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap justify-end">
                    {assignedStaff ? (
                      <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded font-medium flex items-center gap-1">
                        <User className="w-2.5 h-2.5" />
                        <span>Staff: {assignedStaff}</span>
                      </span>
                    ) : null}

                    <button
                      onClick={handleAssignStaff}
                      disabled={assigning}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition shadow-sm font-medium"
                      title="Assign to Franchise Staff"
                    >
                      <UserPlus className="w-3 h-3 text-indigo-600" />
                      <span>{assignedStaff ? 'Reassign' : 'Assign'}</span>
                    </button>

                    <Link
                      href={`${basePrefix}/contacts?search=${encodeURIComponent(activePhone)}`}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition shadow-sm font-medium"
                      title="Open Contact Details"
                    >
                      <User className="w-3 h-3 text-blue-600" />
                      <span className="hidden sm:inline">Contact</span>
                    </Link>

                    <Link
                      href={`${basePrefix}/pipelines?search=${encodeURIComponent(activePhone)}`}
                      className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition shadow-sm font-medium"
                      title="Open Deals Pipeline"
                    >
                      <Briefcase className="w-3 h-3 text-amber-600" />
                      <span className="hidden sm:inline">Deals</span>
                    </Link>

                    <button
                      onClick={() => fetchMessagesForPhone(activePhone)}
                      title="Refresh messages"
                      className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg transition shadow-sm"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingMessages ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Local Sandbox Notice */}
                {providerNotice && (
                  <div className="bg-amber-50 border-b border-amber-200 text-amber-900 text-[11px] px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{providerNotice}</span>
                    </div>
                    <button onClick={() => setProviderNotice(null)} className="text-amber-700 hover:text-amber-900">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Messages Viewport */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#efeae2]/60">
                  {loadingMessages ? (
                    <div className="p-12 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                      <span>Loading messages...</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-xs">
                      <p className="font-semibold text-slate-700">No messages in this conversation yet.</p>
                      <p className="text-[11px] text-slate-500 mt-1">Send a message below to start the conversation.</p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isOut = m.direction === 'outbound'
                      return (
                        <div key={m.id} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[78%] rounded-2xl p-3 text-xs shadow-sm ${
                              isOut
                                ? 'bg-[#d9fdd3] text-slate-900 border border-blue-200/60'
                                : 'bg-white text-slate-900 border border-slate-200/80'
                            }`}
                          >
                            {m.imageUrl && (
                              <div className="mb-2 rounded-xl overflow-hidden max-h-48 bg-slate-100 border border-slate-200">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={m.imageUrl} alt="Attachment" className="w-full h-full object-cover" />
                              </div>
                            )}
                            <p className="whitespace-pre-wrap leading-relaxed">{m.messageText}</p>
                            <div className="flex items-center justify-end gap-1.5 mt-1 text-[9px] text-slate-500 font-mono">
                              <span suppressHydrationWarning>
                                {isMounted && m.createdAt && !isNaN(new Date(m.createdAt).getTime())
                                  ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                  : ''}
                              </span>
                              {isOut && (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    m.status === 'read' ? 'text-blue-500' : 'text-slate-400'
                                  }`}
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Quick Templates Drawer (above composer) */}
                {showTemplatePicker && (
                  <div className="bg-white border-t border-slate-200 p-2.5 max-h-44 overflow-y-auto space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 px-1">
                      <span>Quick Reply Templates</span>
                      <button type="button" onClick={() => setShowTemplatePicker(false)}>
                        <X className="w-3.5 h-3.5" />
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
                          }}
                          className="w-full text-left p-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 text-xs"
                        >
                          <p className="font-bold text-slate-900 truncate">{tpl.name}</p>
                          <p className="text-[10px] text-slate-500 line-clamp-1">{tpl.body}</p>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {/* Reply Input Form */}
                <form
                  onSubmit={handleSendReply}
                  className="p-2.5 sm:p-3 bg-white border-t border-slate-200 flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={loadQuickTemplates}
                    title="Insert Quick Reply Template"
                    className="p-2.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-xl transition-colors shrink-0 border border-slate-200"
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    disabled={sending}
                    placeholder="Type WhatsApp reply..."
                    className="flex-1 bg-slate-50 border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-xl outline-none placeholder:text-slate-400 focus:border-blue-500 disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={sending || !inputText.trim()}
                    className="p-2.5 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-colors shadow-sm flex items-center justify-center shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 text-xs bg-slate-50">
                <MessageSquare className="w-12 h-12 mb-3 opacity-30 text-blue-600" />
                <h4 className="text-sm font-semibold text-slate-800">Select a Conversation</h4>
                <p className="text-[11px] text-slate-500 max-w-sm mt-1">
                  Choose a customer from the left list to review message history and reply securely.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
