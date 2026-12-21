'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  LogIn,
  Lock,
  Mail,
  MessageCircle,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  ShieldCheck,
  Bot,
  Store,
} from 'lucide-react'
import { toast } from 'sonner'

export type LoginPortalKind = 'admin' | 'crm' | 'user'

const PORTAL_META: Record<
  LoginPortalKind,
  {
    badge: string
    title: string
    subtitle: string
    accentGradient: string
    buttonGradient: string
    defaultDest: string
    icon: React.ComponentType<{ className?: string }>
  }
> = {
  admin: {
    badge: 'Admin Portal',
    title: 'Admin Console Login',
    subtitle: 'Manage Website Content, Listings, Approvals, Franchises & Staff',
    accentGradient: 'from-slate-900 via-blue-900 to-indigo-950',
    buttonGradient: 'bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800',
    defaultDest: '/admin/dashboard',
    icon: ShieldCheck,
  },
  crm: {
    badge: 'WhatsApp CRM Workspace',
    title: 'CRM & Automation Login',
    subtitle: 'Live WhatsApp Inbox, Leads, Pipelines, Follow-ups, Templates & Analytics',
    accentGradient: 'from-emerald-800 via-teal-800 to-blue-900',
    buttonGradient: 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700',
    defaultDest: '/crm/dashboard',
    icon: Bot,
  },
  user: {
    badge: 'Merchant & Citizen Portal',
    title: 'Sign In to Choutuppal App',
    subtitle: 'Manage your business listing, leads, offers & stories',
    accentGradient: 'from-blue-700 via-blue-600 to-amber-500',
    buttonGradient: 'gradient-brand hover:opacity-95',
    defaultDest: '/dashboard',
    icon: Store,
  },
}

export function PortalLoginForm({ portal }: { portal: LoginPortalKind }) {
  const router = useRouter()
  const meta = PORTAL_META[portal]
  const PortalIcon = meta.icon

  const [tab, setTab] = useState<'email' | 'whatsapp'>('email')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [magicSent, setMagicSent] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.user) {
          const role = data.user.role
          const isAdmin =
            role === 'SUPER_ADMIN' ||
            role === 'PLATFORM_OPERATOR' ||
            role === 'FRANCHISE_ADMIN' ||
            role === 'FRANCHISE_STAFF' ||
            role === 'STAFF'
          const params = new URLSearchParams(window.location.search)
          const redirectParam = params.get('redirect')
          if (
            redirectParam &&
            redirectParam.startsWith('/') &&
            !redirectParam.startsWith('//') &&
            !redirectParam.includes('://')
          ) {
            if ((redirectParam.startsWith('/admin') || redirectParam.startsWith('/crm')) && !isAdmin) {
              router.replace('/dashboard')
              return
            }
            router.replace(redirectParam)
            return
          }
          if (!isAdmin) {
            router.replace('/dashboard')
          } else {
            router.replace(portal === 'crm' ? '/crm/dashboard' : '/admin/dashboard')
          }
        }
      })
      .catch(() => {})
  }, [router, portal])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const magicToken = params.get('magic')
    const redirectParam = params.get('redirect') || meta.defaultDest

    if (magicToken) {
      setLoading(true)
      fetch(
        `/api/auth/magic-link?token=${encodeURIComponent(magicToken)}&redirect=${encodeURIComponent(redirectParam)}`
      )
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            toast.success('Successfully authenticated via WhatsApp Magic Link!')
            const isAdmin =
              data.role === 'SUPER_ADMIN' ||
              data.role === 'PLATFORM_OPERATOR' ||
              data.role === 'FRANCHISE_ADMIN' ||
              data.role === 'FRANCHISE_STAFF' ||
              data.role === 'STAFF'
            const dest = isAdmin ? meta.defaultDest : '/dashboard'
            router.push(data.redirect || dest)
          } else {
            toast.error(data.error || 'Magic link is invalid or has expired.')
          }
        })
        .catch(() => {
          toast.error('Network error while validating login link.')
        })
        .finally(() => setLoading(false))
    }
  }, [router, meta.defaultDest])

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
      const redirectParam = searchParams?.get('redirect') || undefined

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          portal,
          redirect: redirectParam,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Invalid credentials. Please try again.')
      }

      toast.success(data.message || 'Login successful! Redirecting...')
      const isAdmin =
        data.role === 'SUPER_ADMIN' ||
        data.role === 'PLATFORM_OPERATOR' ||
        data.role === 'FRANCHISE_ADMIN' ||
        data.role === 'FRANCHISE_STAFF' ||
        data.role === 'STAFF'
      const dest = isAdmin ? meta.defaultDest : '/dashboard'
      router.push(data.redirect || dest)
    } catch (err: any) {
      toast.error(err.message || 'Login failed. Please check credentials.')
    } finally {
      setLoading(false)
    }
  }

  async function handleWhatsAppMagicLogin(e: React.FormEvent) {
    e.preventDefault()
    const clean = phone.replace(/\D/g, '')
    if (!clean || clean.length < 10) {
      toast.error('Please enter a valid 10-digit WhatsApp number')
      return
    }

    setLoading(true)
    try {
      const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
      const redirectParam = searchParams?.get('redirect') || meta.defaultDest

      const res = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: clean, redirect: redirectParam }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate WhatsApp login link')
      }

      setMagicSent(true)

      const verifyEndpoint =
        data.verifyUrl ||
        `/api/auth/magic-link?token=${encodeURIComponent(data.token)}&redirect=${encodeURIComponent(redirectParam)}`

      const verifyRes = await fetch(verifyEndpoint)
      const verifyData = await verifyRes.json()

      if (verifyData.success) {
        toast.success('Successfully authenticated! Redirecting...')
        const isAdmin =
          verifyData.role === 'SUPER_ADMIN' ||
          verifyData.role === 'PLATFORM_OPERATOR' ||
          verifyData.role === 'FRANCHISE_ADMIN' ||
          verifyData.role === 'FRANCHISE_STAFF' ||
          verifyData.role === 'STAFF'
        const dest = isAdmin ? meta.defaultDest : '/dashboard'
        router.push(verifyData.redirect || dest)
        return
      } else {
        toast.success('WhatsApp Magic Link sent! Please check your WhatsApp.')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to send WhatsApp login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-6 sm:py-10 px-3 sm:px-4 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-between gap-2 mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Choutuppal.in
          </Link>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700 shadow-sm">
            <PortalIcon className="w-3.5 h-3.5 text-blue-600" />
            {meta.badge}
          </span>
        </div>

        {/* Distinct Portal Header Card */}
        <div
          className={`rounded-t-3xl bg-gradient-to-r ${meta.accentGradient} p-6 text-white shadow-lg`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-1 shadow-md shrink-0">
              <Image
                src="/assets/choutuppal-favicon.png"
                alt="Choutuppal App"
                width={36}
                height={36}
                className="h-9 w-9 object-contain"
                priority
              />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black tracking-tight">{meta.title}</h1>
              <p className="text-[11px] text-white/80 mt-0.5 leading-snug">{meta.subtitle}</p>
            </div>
          </div>

          {/* Dedicated Workspace Portal Switcher Tabs */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 bg-black/20 p-1 rounded-xl text-[11px] font-bold">
            <Link
              href="/admin/login"
              className={`py-1.5 text-center rounded-lg transition ${
                portal === 'admin' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              Admin Login
            </Link>
            <Link
              href="/crm/login"
              className={`py-1.5 text-center rounded-lg transition ${
                portal === 'crm' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              CRM Login
            </Link>
            <Link
              href="/login"
              className={`py-1.5 text-center rounded-lg transition ${
                portal === 'user' ? 'bg-white text-slate-900 shadow-sm' : 'text-white/80 hover:text-white'
              }`}
            >
              User Login
            </Link>
          </div>
        </div>

        <div className="bg-white py-7 px-6 sm:px-8 shadow-xl shadow-slate-200/60 rounded-b-3xl border border-t-0 border-slate-200/80">
          {/* Auth Method Tabs */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-2xl mb-5 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setTab('email')}
              className={`py-2 text-xs font-bold rounded-xl transition cursor-pointer ${
                tab === 'email'
                  ? `${meta.buttonGradient} text-white shadow-sm`
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Email &amp; Password
            </button>
            <button
              type="button"
              onClick={() => setTab('whatsapp')}
              className={`py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'whatsapp'
                  ? `${meta.buttonGradient} text-white shadow-sm`
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              1-Click WhatsApp
            </button>
          </div>

          {tab === 'email' ? (
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address or WhatsApp Phone
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@choutuppal.in"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 ${meta.buttonGradient} text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-60`}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    <span>
                      {portal === 'crm'
                        ? 'Open WhatsApp CRM Dashboard'
                        : portal === 'admin'
                          ? 'Open Admin Dashboard'
                          : 'Sign In to Dashboard'}
                    </span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleWhatsAppMagicLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Your WhatsApp Number (10 digits)
                </label>
                <div className="relative flex">
                  <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-100 text-slate-600 text-xs font-bold">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter 10-digit mobile number"
                    className="w-full bg-slate-50 border border-slate-200 rounded-r-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-2.5 px-4 ${meta.buttonGradient} text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-60`}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying WhatsApp...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-4 w-4" />
                    <span>1-Click Sign In via WhatsApp</span>
                  </>
                )}
              </button>

              {magicSent && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                    <span>WhatsApp Link Generated!</span>
                  </div>
                  <p className="text-[11px] text-blue-700">
                    Session validated — redirecting automatically.
                  </p>
                </div>
              )}
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-600">
              New business owner or citizen?{' '}
              <Link
                href="/register"
                className="font-bold text-blue-700 hover:text-blue-800 underline"
              >
                Register Shop Free &rarr;
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
