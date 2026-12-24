import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { detectAppFlavorFromHost } from '@/lib/pwa-apps'

// Protected path prefixes
const PROTECTED_PREFIXES = ['/admin', '/crm', '/dashboard']
const ADMIN_ONLY_PREFIXES = ['/admin', '/crm']
const LOGIN_ROUTES = new Set(['/login', '/admin/login', '/crm/login'])

function isPrivilegedRole(role?: string): boolean {
  return (
    role === 'SUPER_ADMIN' ||
    role === 'PLATFORM_OPERATOR' ||
    role === 'FRANCHISE_ADMIN' ||
    role === 'FRANCHISE_STAFF' ||
    role === 'STAFF'
  )
}

function parseSessionCookie(cookieValue?: string): any | null {
  if (!cookieValue || !cookieValue.includes('.')) return null
  try {
    const [payloadB64] = cookieValue.split('.')
    const jsonStr = Buffer.from(payloadB64, 'base64url').toString('utf-8')
    const payload = JSON.parse(jsonStr)
    if (!payload.expiresAt || payload.expiresAt < Date.now()) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const sessionCookie = request.cookies.get('session_token')?.value
  const session = parseSessionCookie(sessionCookie)
  const hostFlavor = detectAppFlavorFromHost(request.headers.get('host'))

  // Forward pathname & host flavor to Server Layouts
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', pathname)
  requestHeaders.set('x-app-flavor', hostFlavor)

  // 0. Dedicated Subdomain Routing (e.g., admin.*, crm.*, my.*/dashboard.*)
  // Gives each workspace its own origin so Android/Chrome installs 4 completely separate WebAPKs!
  if (hostFlavor !== 'public') {
    if (pathname === '/manifest.webmanifest') {
      return NextResponse.rewrite(new URL(`/${hostFlavor}/manifest.webmanifest`, request.url))
    }
    if (pathname === '/sw.js') {
      return NextResponse.rewrite(new URL(`/${hostFlavor}/sw.js`, request.url))
    }
    if (pathname === '/') {
      if (hostFlavor === 'admin') {
        if (!session) return NextResponse.redirect(new URL('/admin/login?redirect=/admin/dashboard', request.url))
        if (!isPrivilegedRole(session.role)) return NextResponse.redirect(new URL('/dashboard', request.url))
        requestHeaders.set('x-pathname', '/admin/dashboard')
        return NextResponse.rewrite(new URL('/admin/dashboard', request.url), { request: { headers: requestHeaders } })
      }
      if (hostFlavor === 'crm') {
        if (!session) return NextResponse.redirect(new URL('/crm/login?redirect=/crm/inbox', request.url))
        if (!isPrivilegedRole(session.role)) return NextResponse.redirect(new URL('/dashboard', request.url))
        requestHeaders.set('x-pathname', '/crm/inbox')
        return NextResponse.rewrite(new URL('/crm/inbox', request.url), { request: { headers: requestHeaders } })
      }
      if (hostFlavor === 'dashboard') {
        if (!session) return NextResponse.redirect(new URL('/login?redirect=/dashboard', request.url))
        requestHeaders.set('x-pathname', '/dashboard')
        return NextResponse.rewrite(new URL('/dashboard', request.url), { request: { headers: requestHeaders } })
      }
    }
  }

  // Always allow PWA manifests and scoped service workers without auth redirects
  // (browsers & WebAPK minters fetch manifests/SW without session cookies)
  if (pathname.endsWith('/manifest.webmanifest') || pathname.endsWith('/sw.js')) {
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  // 1. Login pages (/login, /admin/login, /crm/login): redirect away only if already signed in
  if (LOGIN_ROUTES.has(pathname)) {
    if (session) {
      const hasAdminAccess = isPrivilegedRole(session.role)
      const requestedRedirect = request.nextUrl.searchParams.get('redirect')

      if (
        requestedRedirect &&
        requestedRedirect.startsWith('/') &&
        !requestedRedirect.startsWith('//') &&
        !requestedRedirect.includes('://')
      ) {
        const isTargetAdmin = ADMIN_ONLY_PREFIXES.some(
          (prefix) => requestedRedirect === prefix || requestedRedirect.startsWith(`${prefix}/`)
        )
        if (!isTargetAdmin || hasAdminAccess) {
          return NextResponse.redirect(new URL(requestedRedirect, request.url))
        }
      }

      const defaultTarget = !hasAdminAccess
        ? '/dashboard'
        : pathname === '/crm/login'
          ? '/crm/inbox'
          : '/admin/dashboard'

      return NextResponse.redirect(new URL(defaultTarget, request.url))
    }
    return NextResponse.next({ request: { headers: requestHeaders } })
  }

  // 2. Check if current route requires authentication
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )

  if (isProtected) {
    if (!session) {
      const targetLoginPath = pathname.startsWith('/crm')
        ? '/crm/login'
        : pathname.startsWith('/admin')
          ? '/admin/login'
          : '/login'
      const loginUrl = new URL(targetLoginPath, request.url)
      loginUrl.searchParams.set('redirect', pathname)
      const response = NextResponse.redirect(loginUrl)
      if (sessionCookie) {
        response.cookies.delete('session_token')
      }
      return response
    }

    // Role check: public users / merchants cannot access /admin or /crm
    const isPrivilegedRoute = ADMIN_ONLY_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )

    if (isPrivilegedRoute) {
      const hasAdminAccess = isPrivilegedRole(session.role)
      if (!hasAdminAccess) {
        return NextResponse.redirect(new URL('/dashboard', request.url))
      }
    }
  }

  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: [
    '/',
    '/manifest.webmanifest',
    '/sw.js',
    '/admin',
    '/admin/:path*',
    '/crm',
    '/crm/:path*',
    '/dashboard',
    '/dashboard/:path*',
    '/login',
  ],
}
