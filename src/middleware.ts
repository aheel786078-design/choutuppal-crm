import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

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

  // Forward pathname to Server Layouts so /admin/login and /crm/login render cleanly without dashboard sidebars
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', pathname)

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
          ? '/crm/dashboard'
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
    '/admin',
    '/admin/:path*',
    '/crm',
    '/crm/:path*',
    '/dashboard',
    '/dashboard/:path*',
    '/login',
  ],
}
