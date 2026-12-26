import { NextResponse } from 'next/server'
import { getSupabaseAdminClient, isSupabaseConfigured } from '@/lib/supabase'
import { createSignedSessionToken, SESSION_COOKIE_NAME } from '@/lib/auth-server'
import { FLAGSHIP_TERRITORY_ID, loadStore } from '@/lib/store'
import { normalizeIndianPhoneNumber } from '@/lib/crm-duplicates'
import { verifyPasswordArgon2id } from '@/lib/password-hash'
import { getClientIp, rateLimit, rateLimitExceededResponse } from '@/lib/rate-limit'
import { withTelemetry } from '@/lib/telemetry'

export const dynamic = 'force-dynamic'

// Argon2id hashes for built-in administrative fallback accounts (no plaintext secrets stored in source)
const BUILTIN_CREDENTIALS = [
  {
    userId: 'usr_admin',
    email: 'admin@choutuppal.in',
    phone: '9441348175',
    name: 'Super Admin',
    role: 'SUPER_ADMIN',
    territoryId: 'territory_choutuppal',
    franchiseId: null as string | null,
    passwordHash:
      '$argon2id$v=19$m=19456,t=2,p=1$Ch6tfnStAeITzfAB8ZhbpA$KfPhPN8GKiT+DCNRr3a/PM0Csle/6OEZGXjRQX1KILg',
  },
  {
    userId: 'usr_operator',
    email: 'operator@choutuppal.in',
    phone: '9494348175',
    name: 'Choutuppal Platform Operator',
    role: 'PLATFORM_OPERATOR',
    territoryId: 'territory_choutuppal',
    franchiseId: null as string | null,
    passwordHash:
      '$argon2id$v=19$m=19456,t=2,p=1$Ch6tfnStAeITzfAB8ZhbpA$KfPhPN8GKiT+DCNRr3a/PM0Csle/6OEZGXjRQX1KILg',
  },
  {
    userId: 'usr_nalgonda_admin',
    email: 'nalgonda.admin@choutuppal.in',
    phone: '9848012345',
    name: 'Nalgonda Franchise Admin',
    role: 'FRANCHISE_ADMIN',
    territoryId: 'territory_nalgonda',
    franchiseId: 'fr_nalgonda_1793019978034',
    passwordHash:
      '$argon2id$v=19$m=19456,t=2,p=1$sJ5emN7XnJBN9A9epvtonw$biYbPdL0vbXcvyNryVGzYo/cFRwsnTTxFeXBBzB315Y',
  },
  {
    userId: 'usr_suryapet_admin',
    email: 'suryapet.admin@choutuppal.in',
    phone: '9848098765',
    name: 'Suryapet Franchise Admin',
    role: 'FRANCHISE_ADMIN',
    territoryId: 'territory_suryapet',
    franchiseId: 'fr_1',
    passwordHash:
      '$argon2id$v=19$m=19456,t=2,p=1$2Tx8F0Hm29HgpiGUvrhOVg$fcf5wWMrNLWG+fz3BmSiC9J5oUxeXyk8MUfDSRXAPX0',
  },
]

export async function POST(req: Request) {
  return withTelemetry('/api/auth/login', req, async () => {
    try {
      const ip = getClientIp(req)
      const rl = await rateLimit(`auth:login:${ip}`, 10, 60)
      if (!rl.allowed) {
        return rateLimitExceededResponse(rl, 'Too many login attempts. Please wait a minute before retrying.')
      }

      const body = await req.json().catch(() => ({}))
      const { email, phone, password, redirect: requestedRedirect, portal } = body

      if (!password || typeof password !== 'string') {
        return NextResponse.json({ success: false, error: 'Password is required.' }, { status: 400 })
      }

      if (!email && !phone) {
        return NextResponse.json(
          { success: false, error: 'Please provide either an Email address or WhatsApp phone number.' },
          { status: 400 }
        )
      }

      const resolvedEmail = email ? String(email).trim().toLowerCase() : ''
      const resolvedPhone = phone ? normalizeIndianPhoneNumber(String(phone)) : ''

      let authenticatedUser: {
        userId: string
        email: string
        phone: string
        name: string
        role: string
        territoryId: string
        franchiseId?: string | null
      } | null = null

      const supabase = getSupabaseAdminClient()

      // 1. Check Supabase Auth if available
      if (isSupabaseConfigured && supabase) {
        try {
          let authEmailToTry = resolvedEmail

          if (!authEmailToTry && resolvedPhone) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id')
              .eq('phone', resolvedPhone)
              .single()

            if (profile) {
              const { data: userData } = await supabase.auth.admin.getUserById(profile.id)
              if (userData?.user?.email) {
                authEmailToTry = userData.user.email
              }
            }
          }

          if (authEmailToTry) {
            const { data: signInData, error: signInErr } = await supabase.auth.signInWithPassword({
              email: authEmailToTry,
              password,
            })

            if (!signInErr && signInData.user) {
              const authUser = signInData.user
              const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', authUser.id)
                .single()

              authenticatedUser = {
                userId: authUser.id,
                email: authUser.email || authEmailToTry,
                phone: profile?.phone || resolvedPhone || authUser.phone || '',
                name: profile?.full_name || authUser.user_metadata?.name || 'Portal User',
                role: profile?.role || authUser.user_metadata?.role || 'MERCHANT',
                territoryId: profile?.territory_id || authUser.user_metadata?.territory_id || FLAGSHIP_TERRITORY_ID,
                franchiseId: profile?.franchise_id || authUser.user_metadata?.franchise_id || null,
              }
            }
          }
        } catch (sbErr) {
          console.warn('[Auth Login] Supabase Auth check error, falling back to Argon2id credentials:', sbErr)
        }
      }

      // 2. Argon2id Local Fallback Credentials + Registered Local Users
      if (!authenticatedUser) {
        const builtinMatch = BUILTIN_CREDENTIALS.find(
          (acc) =>
            (resolvedEmail && acc.email === resolvedEmail) ||
            (resolvedPhone && acc.phone === resolvedPhone)
        )
        if (builtinMatch && (await verifyPasswordArgon2id(password, builtinMatch.passwordHash))) {
          authenticatedUser = {
            userId: builtinMatch.userId,
            email: builtinMatch.email,
            phone: builtinMatch.phone,
            name: builtinMatch.name,
            role: builtinMatch.role,
            territoryId: builtinMatch.territoryId,
            franchiseId: builtinMatch.franchiseId,
          }
        }
      }

      if (!authenticatedUser) {
        try {
          const store = loadStore()
          const localUser = (store.users || []).find(
            (u: any) =>
              ((resolvedEmail && u.email?.toLowerCase() === resolvedEmail) ||
                (resolvedPhone && u.phone === resolvedPhone)) &&
              typeof u.passwordHash === 'string'
          ) as any
          if (localUser && (await verifyPasswordArgon2id(password, localUser.passwordHash))) {
            authenticatedUser = {
              userId: localUser.id,
              email: localUser.email || '',
              phone: localUser.phone || '',
              name: localUser.name || 'Portal User',
              role: localUser.role || 'MERCHANT',
              territoryId: localUser.territoryId || FLAGSHIP_TERRITORY_ID,
              franchiseId: localUser.franchiseId || null,
            }
          }
        } catch {
          // ignore store fallback errors
        }
      }

      if (!authenticatedUser) {
        return NextResponse.json(
          { success: false, error: 'Invalid email/phone or password. Please try again.' },
          { status: 401 }
        )
      }

      const sessionToken = createSignedSessionToken({
        userId: authenticatedUser.userId,
        phone: authenticatedUser.phone,
        role: authenticatedUser.role,
        territoryId: authenticatedUser.territoryId,
      })

      let targetRedirect = portal === 'crm' ? '/crm/inbox' : '/admin/dashboard'
      if (
        requestedRedirect &&
        requestedRedirect.startsWith('/') &&
        !requestedRedirect.startsWith('//') &&
        !requestedRedirect.includes('://')
      ) {
        targetRedirect = requestedRedirect
      } else {
        if (
          authenticatedUser.role === 'SUPER_ADMIN' ||
          authenticatedUser.role === 'PLATFORM_OPERATOR' ||
          authenticatedUser.role === 'FRANCHISE_ADMIN' ||
          authenticatedUser.role === 'FRANCHISE_STAFF'
        ) {
          targetRedirect = portal === 'crm' ? '/crm/inbox' : '/admin/dashboard'
        } else {
          targetRedirect = '/dashboard'
        }
      }

      const response = NextResponse.json({
        success: true,
        authenticated: true,
        user: authenticatedUser,
        redirect: targetRedirect,
        message: `Welcome back, ${authenticatedUser.name}! Authentication successful.`,
      })

      const isProd = process.env.NODE_ENV === 'production'
      if (response.cookies?.set) {
        response.cookies.set({
          name: SESSION_COOKIE_NAME,
          value: sessionToken,
          httpOnly: true,
          secure: isProd,
          sameSite: 'lax',
          path: '/',
          maxAge: 24 * 60 * 60,
        })
      } else {
        response.headers.append(
          'set-cookie',
          `${SESSION_COOKIE_NAME}=${sessionToken}; Path=/; Max-Age=${24 * 60 * 60}; HttpOnly; SameSite=Lax${isProd ? '; Secure' : ''}`
        )
      }

      return response
    } catch (err: any) {
      return NextResponse.json({ success: false, error: err.message || 'Internal server error' }, { status: 500 })
    }
  })
}
