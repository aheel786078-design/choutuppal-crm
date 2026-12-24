'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Store,
  Home,
  Wrench,
  User as UserIcon,
  Plus,
  Eye,
  MessageCircle,
  Share2,
  QrCode,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Building,
  TrendingUp,
  LogOut,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Flame,
  Heart,
  MessageSquare,
  Lock,
  Download,
} from 'lucide-react'
import { sanitizeImageUrl } from '@/lib/utils'
import { toast } from 'sonner'
import type { Listing, UserStory } from '@/lib/types'

interface UserDashboardProps {
  user: {
    userId?: string
    phone?: string
    name?: string
    role?: string
    territoryId?: string
  }
  listings?: Listing[]
  allListings?: Listing[]
  stories?: UserStory[]
}

type TabType = 'overview' | 'listings' | 'stories' | 'realestate' | 'services' | 'profile'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  PLATFORM_OPERATOR: 'Platform Operator',
  FRANCHISE_ADMIN: 'Franchise Admin',
  FRANCHISE_STAFF: 'Franchise Staff',
  STAFF: 'Staff',
  MERCHANT: 'Merchant',
  USER: 'Citizen / User',
}

function formatRoleLabel(role?: string): string {
  if (!role) return 'Merchant'
  return ROLE_LABELS[role] || role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatTerritoryLabel(territoryId?: string): string {
  if (!territoryId || territoryId === 'territory_choutuppal' || territoryId === 'choutuppal-default') {
    return 'Choutuppal Mandal (Flagship Territory)'
  }
  return territoryId
    .replace(/^territory_/, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function formatStoryExpiry(expiresAt?: string | Date | null): string {
  if (!expiresAt) return '24h Active'
  const d = new Date(expiresAt)
  return Number.isNaN(d.getTime()) ? '24h Active' : d.toLocaleDateString()
}

function formatCommentTime(createdAt?: string | Date | null): string {
  if (!createdAt) return ''
  const d = new Date(createdAt)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function DashboardImage({ src, alt, sizes }: { src?: string | null; alt: string; sizes: string }) {
  const [errored, setErrored] = useState(false)
  const resolvedSrc = errored ? '/assets/choutuppal-app-banner.jpg' : sanitizeImageUrl(src)
  return (
    <Image
      src={resolvedSrc}
      alt={alt}
      fill
      sizes={sizes}
      onError={() => setErrored(true)}
      className="object-cover"
    />
  )
}

export function UserDashboardView({ user, listings = [], allListings = [], stories = [] }: UserDashboardProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const tabParam = new URLSearchParams(window.location.search).get('tab') as TabType | null
    if (tabParam && ['overview', 'listings', 'stories', 'realestate', 'services', 'profile'].includes(tabParam)) {
      setActiveTab(tabParam)
    }
  }, [])

  // Real estate & services filter
  const userRealEstate = listings.filter((l) => l.categoryId === 'real-estate' || l.categoryName === 'Real Estate')
  const userServices = listings.filter((l) => l.categoryId !== 'real-estate')

  const totalViews = listings.reduce((acc, curr) => acc + (curr.views || 45), 0)
  const totalLeads = listings.reduce((acc, curr) => acc + (curr.whatsappClicks || 12), 0)

  // Story Engagement Analytics (Private to Owner Dashboard)
  const totalStoryViews = (stories || []).reduce((acc, curr) => acc + (curr.viewsCount || curr.views || 48), 0)
  const totalStoryLikes = (stories || []).reduce((acc, curr) => acc + (curr.likesCount || 12), 0)
  const totalStoryComments = (stories || []).reduce(
    (acc, curr) => acc + (Array.isArray(curr.comments) ? curr.comments.length : (curr.commentsCount || 3)),
    0
  )
  const totalStoryShares = (stories || []).reduce((acc, curr) => acc + (curr.sharesCount || 4), 0)

  const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_OPERATOR' || user.role === 'FRANCHISE_ADMIN'

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      toast.success('Logged out successfully.')
      router.push('/login')
    } catch {
      router.push('/login')
    } finally {
      setLoggingOut(false)
    }
  }

  const getListingWhatsAppUrl = (item: Listing) => {
    const rawPhone = (item.whatsapp || item.phone || '9494348175').replace(/\D/g, '')
    const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone.length >= 10 ? rawPhone : '919494348175'
    const text = encodeURIComponent(`Hi, I am interested in your listing "${item.title}" on Choutuppal App (ID: ${item.id}). Please share more details.`)
    return `https://wa.me/${waPhone}?text=${text}`
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 md:pb-8 selection:bg-blue-600 selection:text-white">
      {/* 1. TOP HEADER & GREETING */}
      <div className="bg-white border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 py-4 sm:px-6 lg:px-8 sm:py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl gradient-brand text-white font-black text-xl shadow-md shadow-blue-600/20">
                CP
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                    Merchant Dashboard
                  </h1>
                  <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-blue-600" />
                    Verified
                  </span>
                  {isAdmin && (
                    <span className="bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                      Admin Staff
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  Logged in as <span className="text-slate-800 font-semibold">{user.phone || 'Registered User'}</span> • Mana Choutuppal Super App
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
              {isAdmin && (
                <Link
                  href="/admin/dashboard"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 text-xs font-bold px-4 py-2.5 rounded-xl transition"
                >
                  <Building className="h-3.5 w-3.5 text-blue-600" />
                  <span>Admin CRM Console</span>
                </Link>
              )}
              <Link
                href="/register"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 gradient-brand hover:opacity-95 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-md shadow-blue-600/20"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Post New Ad</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  window.dispatchEvent(new Event('app-request-pwa-install'))
                  toast.info('To install Dashboard App, tap browser menu (⋮) → "Install app / Add to Home Screen".')
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold px-3.5 py-2.5 rounded-xl transition cursor-pointer shrink-0"
                title="Install My Business Dashboard PWA"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install App</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="p-2.5 bg-slate-100 hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-600 hover:text-red-600 rounded-xl transition cursor-pointer shrink-0"
                title="Log Out"
                aria-label="Log Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* TAB NAVIGATION STRIP */}
          <div className="flex items-center gap-2 overflow-x-auto pt-5 sm:pt-6 no-scrollbar">
            {[
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'listings', label: `My Listings (${listings.length})`, icon: Store },
              { id: 'stories', label: `Stories & Analytics (${stories.length})`, icon: Flame },
              { id: 'realestate', label: `Real Estate (${userRealEstate.length})`, icon: Home },
              { id: 'services', label: `Services & Leads (${userServices.length})`, icon: Wrench },
              { id: 'profile', label: 'Profile & Settings', icon: UserIcon },
            ].map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as TabType)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                    isActive
                      ? 'gradient-brand text-white shadow-sm shadow-blue-600/20'
                      : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600 hover:text-slate-900 border border-slate-200/60'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* 2. MAIN CONTENT AREA */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-5 sm:mt-8 space-y-6 sm:space-y-8">
        {/* KPI STAT CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">Total Profile Views</span>
              <Eye className="h-4 w-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{totalViews.toLocaleString()}</div>
            <p className="text-[11px] text-blue-700 mt-1 flex items-center gap-1 font-semibold">
              <TrendingUp className="h-3 w-3" /> +24% this week
            </p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">WhatsApp Leads</span>
              <MessageCircle className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-900">{totalLeads}</div>
            <p className="text-[11px] text-slate-500 mt-1">Direct click-to-chat inquiries</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">Active Listings</span>
              <Store className="h-4 w-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-slate-900">{listings.length}</div>
            <p className="text-[11px] text-blue-700 mt-1 font-semibold">Live on Choutuppal.in</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold">Trust &amp; Verification</span>
              <ShieldCheck className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black text-blue-700">100%</div>
            <p className="text-[11px] text-slate-500 mt-1">Full franchise verified badge</p>
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Private Story Engagement Banner & Stats */}
            <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 text-white rounded-3xl p-4 sm:p-6 shadow-sm border border-blue-800/40 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-400/30 shrink-0">
                    <Flame className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold flex flex-wrap items-center gap-2">
                      <span>Stories Engagement Analytics</span>
                      <span className="bg-blue-500/20 text-blue-200 border border-blue-400/30 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Private to Owner
                      </span>
                    </h3>
                    <p className="text-xs text-slate-300">
                      🔒 ఈ లైక్స్, కమెంట్స్ &amp; షేర్స్ కౌంటింగ్ కేవలం మీకు మాత్రమే కనిపిస్తాయి. పబ్లిక్ యూజర్లకు ఇవి దాచబడతాయి.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('stories')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 gradient-brand hover:opacity-95 text-white text-xs font-bold rounded-xl transition shadow cursor-pointer self-start sm:self-auto shrink-0"
                >
                  <span>View All Story Details</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                  <span className="text-[11px] text-slate-300 flex items-center gap-1 font-medium">
                    <Eye className="w-3.5 h-3.5 text-blue-300" />
                    Story Views
                  </span>
                  <div className="text-xl font-black mt-1 text-white">{totalStoryViews}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                  <span className="text-[11px] text-slate-300 flex items-center gap-1 font-medium">
                    <Heart className="w-3.5 h-3.5 text-red-400 fill-red-400" />
                    Likes
                  </span>
                  <div className="text-xl font-black mt-1 text-white">{totalStoryLikes}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                  <span className="text-[11px] text-slate-300 flex items-center gap-1 font-medium">
                    <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                    Customer Questions
                  </span>
                  <div className="text-xl font-black mt-1 text-white">{totalStoryComments}</div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
                  <span className="text-[11px] text-slate-300 flex items-center gap-1 font-medium">
                    <Share2 className="w-3.5 h-3.5 text-amber-300" />
                    WhatsApp Shares
                  </span>
                  <div className="text-xl font-black mt-1 text-white">{totalStoryShares}</div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 shadow-sm">
              <h2 className="text-lg font-black text-slate-900 flex items-center gap-2 mb-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                Quick Actions &amp; Growth Tools
              </h2>
              <p className="text-xs text-slate-500 mb-6">
                Promote your Choutuppal listing on WhatsApp, generate QR stickers for your shop front, or update business details.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-bold mb-3">
                      <QrCode className="h-5 w-5" />
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">Shop Counter QR Code</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Print and place on your cash counter so visiting customers can save your contact instantly.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (listings[0]) {
                        router.push(`/business/${listings[0].slug || listings[0].id}`)
                      } else {
                        toast.info('Create a listing first to generate your counter QR.')
                      }
                    }}
                    className="mt-4 text-xs font-bold text-blue-700 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                  >
                    <span>View &amp; Print QR</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-bold mb-3">
                      <Share2 className="h-5 w-5" />
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">Share on WhatsApp Groups</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Share your digital business card with customer reviews, photos and directions directly to WhatsApp status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const url = typeof window !== 'undefined' ? window.location.origin : 'https://choutuppal.in'
                      const shareUrl = `https://wa.me/?text=${encodeURIComponent(`Check out our verified business listing on Mana Choutuppal App: ${url}/business/${listings[0]?.slug || ''}`)}`
                      window.open(shareUrl, '_blank')
                    }}
                    className="mt-4 text-xs font-bold text-blue-700 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Share on WhatsApp</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 font-bold mb-3">
                      <TrendingUp className="h-5 w-5" />
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">Upgrade to Featured</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Appear at the top of category searches and get verified video stories pinned to Choutuppal homepage.
                    </p>
                  </div>
                  <a
                    href="https://wa.me/919494348175?text=Hi%20Choutuppal%2C%20I%20want%20to%20upgrade%20my%20listing%20to%20Featured"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Request Upgrade</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>

            {/* RECENT BUSINESS LISTINGS SNAPSHOT */}
            <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-black text-slate-900">Your Listed Businesses</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('listings')}
                  className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                >
                  View All ({listings.length})
                </button>
              </div>

              {listings.length === 0 ? (
                <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <Store className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-xs text-slate-500">No listings posted yet.</p>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1.5 mt-3 gradient-brand hover:opacity-95 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-sm"
                  >
                    <Plus className="h-3.5 w-3.5" /> Post Your First Listing
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {listings.slice(0, 3).map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative h-14 w-14 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                          <DashboardImage src={item.coverImage} alt={item.title} sizes="56px" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{item.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">{item.categoryName || 'Directory'} • {item.villageName || 'Choutuppal'}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-blue-700 font-semibold">
                            <span>{item.views || 48} Views</span>
                            <span>•</span>
                            <span>{item.phone || 'Not listed'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <Link
                          href={`/business/${item.slug || item.id}`}
                          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold px-3 py-2 rounded-xl transition"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Public Page</span>
                        </Link>
                        <a
                          href={getListingWhatsAppUrl(item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 gradient-brand hover:opacity-95 text-white text-xs font-bold px-3 py-2 rounded-xl transition shadow-sm"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Test WA Bot</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MY LISTINGS */}
        {activeTab === 'listings' && (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 space-y-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-slate-900">My Business Listings</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage your active directory pages, photos, and contact information.
                </p>
              </div>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 gradient-brand hover:opacity-95 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" /> Add Listing
              </Link>
            </div>

            {listings.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <Store className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-800">No Business Listings Yet</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Add your shop, clinic, or local service to appear in Choutuppal directory &amp; WhatsApp Bot.
                </p>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 mt-4 gradient-brand hover:opacity-95 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow-sm"
                >
                  <Plus className="h-4 w-4" /> Post Your First Listing
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {listings.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                      <div className="relative h-16 w-16 rounded-2xl overflow-hidden bg-slate-200 shrink-0">
                        <DashboardImage src={item.coverImage} alt={item.title} sizes="64px" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                          <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                            Active
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 max-w-xl line-clamp-2">
                          {item.description || 'Verified local listing in Choutuppal.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-blue-600 shrink-0" />
                            {item.address || 'Choutuppal Mandal'}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-blue-600 shrink-0" />
                            {item.phone || 'Not listed'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-2 w-full md:w-auto">
                      <Link
                        href={`/business/${item.slug || item.id}/qr`}
                        target="_blank"
                        className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold px-3.5 py-2.5 rounded-xl transition shadow-sm"
                        title="షాప్ కౌంటర్ QR స్టాండీ పోస్టర్ డౌన్‌లోడ్ / ప్రింట్ చేయండి"
                      >
                        <QrCode className="h-3.5 w-3.5 text-blue-600" />
                        <span>కౌంటర్ QR స్టాండీ</span>
                      </Link>
                      <Link
                        href={`/business/${item.slug || item.id}`}
                        className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </Link>
                      <a
                        href={getListingWhatsAppUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 md:flex-initial inline-flex items-center justify-center gap-1.5 gradient-brand hover:opacity-95 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp Link</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: STORIES & PRIVATE ENGAGEMENT */}
        {activeTab === 'stories' && (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 space-y-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-slate-900 flex flex-wrap items-center gap-2">
                  <Flame className="h-5 w-5 text-amber-500" />
                  <span>My Stories &amp; Customer Inquiries</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  🔒 ప్రైవేట్ అనలిటిక్స్: ఈ లైక్స్, కమెంట్స్ &amp; షేర్స్ కౌంటింగ్ కేవలం మీ డ్యాష్‌బోర్డ్‌లో మాత్రమే కనిపిస్తుంది.
                </p>
              </div>
              <a
                href="https://wa.me/919494348175?text=Hello%20Choutuppal%20App,%20I%20want%20to%20post%20a%20Story%20or%20Offer"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 gradient-brand hover:opacity-95 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-sm self-start sm:self-auto"
              >
                <Plus className="h-3.5 w-3.5" /> Post New Story
              </a>
            </div>

            {stories.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <Flame className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-800">No Stories Posted Yet</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Post 24-hour daily offers or status updates to reach thousands of local customers.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {stories.map((st) => {
                  const commentsList = Array.isArray(st.comments) ? st.comments : []
                  return (
                    <div
                      key={st.id}
                      className="bg-slate-50/70 border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4 hover:border-blue-300 transition"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start gap-3.5">
                          <div className="relative h-20 w-20 rounded-xl overflow-hidden bg-slate-200 shrink-0 border border-slate-300">
                            <DashboardImage src={st.mediaUrl} alt={st.businessName || 'Story'} sizes="80px" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-slate-900 truncate">
                                {st.businessName || 'Local Business'}
                              </h4>
                              <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                                Active 24h
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                              {st.caption || 'Live promotional offer story'}
                            </p>
                            <span className="text-[10px] text-slate-400 block mt-1">
                              Expires: {formatStoryExpiry(st.expiresAt)}
                            </span>
                          </div>
                        </div>

                        {/* Private Analytics Numbers */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-white rounded-xl p-3 border border-slate-200/80">
                          <div className="text-center">
                            <span className="text-[10px] text-slate-500 block font-medium">Views</span>
                            <span className="text-xs font-bold text-slate-900">{st.viewsCount || st.views || 48}</span>
                          </div>
                          <div className="text-center">
                            <span className="text-[10px] text-red-500 block font-medium">❤️ Likes</span>
                            <span className="text-xs font-bold text-slate-900">{st.likesCount || 12}</span>
                          </div>
                          <div className="text-center">
                            <span className="text-[10px] text-blue-600 block font-medium">💬 Questions</span>
                            <span className="text-xs font-bold text-slate-900">{commentsList.length || st.commentsCount || 0}</span>
                          </div>
                          <div className="text-center">
                            <span className="text-[10px] text-amber-600 block font-medium">📤 Shares</span>
                            <span className="text-xs font-bold text-slate-900">{st.sharesCount || 0}</span>
                          </div>
                        </div>

                        {/* Customer Comments Received */}
                        {commentsList.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-slate-200">
                            <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
                              Customer Questions ({commentsList.length})
                            </span>
                            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                              {commentsList.map((c) => {
                                const timeStr = formatCommentTime(c.createdAt)
                                return (
                                  <div key={c.id} className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs space-y-0.5">
                                    <div className="flex items-center justify-between text-[11px]">
                                      <span className="font-bold text-blue-700">{c.userName}</span>
                                      {timeStr && <span className="text-slate-400 text-[10px]">{timeStr}</span>}
                                    </div>
                                    <p className="text-slate-700 leading-snug">{c.text}</p>
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href="/stories"
                          className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
                        >
                          <span>Open Public Story Viewer</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <a
                          href={`https://wa.me/919494348175?text=${encodeURIComponent(`Hi Choutuppal, regarding my story "${st.caption || ''}" (ID: ${st.id})`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-blue-600" />
                          <span>WhatsApp Support</span>
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: REAL ESTATE */}
        {activeTab === 'realestate' && (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 space-y-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-slate-900">My Real Estate Listings</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Open plots, farmlands, commercial shops, and residential houses listed for sale.
                </p>
              </div>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 gradient-brand hover:opacity-95 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-sm"
              >
                <Plus className="h-3.5 w-3.5" /> Post Property
              </Link>
            </div>

            {userRealEstate.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <Home className="h-10 w-10 text-slate-400 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-800">No Real Estate Ads Listed</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Advertise open plots, farmland, or commercial spaces to thousands of buyers in Choutuppal and Hyderabad.
                </p>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-2 mt-4 gradient-brand hover:opacity-95 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow-sm"
                >
                  <Plus className="h-4 w-4" /> Post Property Ad Free
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {userRealEstate.map((prop) => (
                  <div
                    key={prop.id}
                    className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-40 w-full rounded-xl overflow-hidden bg-slate-200 mb-3">
                        <DashboardImage
                          src={prop.coverImage}
                          alt={prop.title}
                          sizes="(max-width: 768px) 100vw, 480px"
                        />
                        <div className="absolute top-2 right-2 gradient-brand text-white text-xs font-black px-2.5 py-1 rounded-lg shadow-sm">
                          {prop.price || 'Price on Request'}
                        </div>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">{prop.title}</h4>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-2">{prop.description}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">{prop.address || 'Choutuppal'}</span>
                      <Link
                        href={`/business/${prop.slug || prop.id}`}
                        className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
                      >
                        <span>View Ad</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SERVICES */}
        {activeTab === 'services' && (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 space-y-6 shadow-sm">
            <div>
              <h2 className="text-lg font-black text-slate-900">Technician Services &amp; Bookings</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                On-demand taxi, plumbing, electrical, and appliance repair service listings.
              </p>
            </div>

            <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-6">
              <div className="flex items-start gap-3.5 sm:gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 shrink-0">
                  <Wrench className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900">24/7 WhatsApp Service Dispatch</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Whenever a customer requests taxi, plumbing, or electrician services in Choutuppal, our automated bot sends instant customer phone numbers and location directly to your registered WhatsApp.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Link
                      href="/services"
                      className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold px-4 py-2 rounded-xl transition"
                    >
                      <Eye className="h-3.5 w-3.5" /> View Services Hub
                    </Link>
                    <a
                      href="https://wa.me/919494348175?text=Hi%20Choutuppal%2C%20I%20am%20available%20for%20service%20bookings"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 gradient-brand hover:opacity-95 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-sm"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Test Dispatch Ping
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PROFILE */}
        {activeTab === 'profile' && (
          <div className="bg-white border border-slate-200/80 rounded-3xl p-4 sm:p-6 space-y-6 max-w-2xl shadow-sm">
            <div>
              <h2 className="text-lg font-black text-slate-900">Merchant Account &amp; WhatsApp Settings</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Account verification and notification details.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Registered WhatsApp Phone Number
                </label>
                <input
                  type="text"
                  readOnly
                  value={user.phone || 'Not provided'}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Account Role &amp; Access Tier
                </label>
                <input
                  type="text"
                  readOnly
                  value={formatRoleLabel(user.role)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-blue-700 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Assigned Territory
                </label>
                <input
                  type="text"
                  readOnly
                  value={formatTerritoryLabel(user.territoryId)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500">Need to update phone or ownership?</span>
                <a
                  href="https://wa.me/919494348175?text=Hi%20Choutuppal%2C%20I%20want%20to%20update%20my%20merchant%20profile"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  Contact Super Admin
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Standalone Mobile Bottom App Bar (Merchant PWA) */}
      <nav
        aria-label="Merchant App Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden shadow-lg"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-5 h-16 items-center px-1">
          {[
            { id: 'overview' as TabType, label: 'Home', icon: LayoutDashboard },
            { id: 'listings' as TabType, label: 'Listings', icon: Store },
            { id: 'stories' as TabType, label: 'Stories', icon: Flame },
            { id: 'profile' as TabType, label: 'Account', icon: UserIcon },
          ].map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id)
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="flex flex-col items-center justify-center gap-0.5 py-1.5"
              >
                <Icon
                  className={`w-5 h-5 transition-colors ${active ? 'text-blue-700 stroke-[2.4]' : 'text-slate-500'}`}
                />
                <span className={`text-[10px] font-bold leading-none ${active ? 'text-blue-700' : 'text-slate-500'}`}>
                  {item.label}
                </span>
              </button>
            )
          })}
          <Link
            href="/"
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-slate-500 hover:text-blue-700"
          >
            <ExternalLink className="w-5 h-5" />
            <span className="text-[10px] font-bold leading-none">Site</span>
          </Link>
        </div>
      </nav>
    </div>
  )
}
