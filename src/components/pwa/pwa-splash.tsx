'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { detectAppFlavor } from '@/lib/pwa-apps'
import './pwa-splash.css'

const SPLASH_SESSION_KEY = 'choutuppal_pwa_splash_v1'
const LAYER_COUNT = 16
const SPLASH_DURATION_MS = 2000
const FADE_OUT_MS = 250

/**
 * Renders the 2s CSS 3D Choutuppal App launch splash once per mobile PWA standalone session.
 * Skips desktop, regular browser tabs, and admin/CRM/dashboard sub-apps.
 */
export function PWASplash() {
  const [phase, setPhase] = useState<'idle' | 'active' | 'hiding'>('idle')
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const removeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current)
    if (removeTimerRef.current) clearTimeout(removeTimerRef.current)
    hideTimerRef.current = null
    removeTimerRef.current = null
  }, [])

  const dismissSplash = useCallback(() => {
    clearTimers()
    setPhase('hiding')
    removeTimerRef.current = setTimeout(() => {
      setPhase('idle')
    }, FADE_OUT_MS)
  }, [clearTimers])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const flavor = detectAppFlavor(window.location.pathname, window.location.hostname)
    if (flavor !== 'public') return

    const isMobile =
      window.matchMedia('(max-width: 900px)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    if (!isMobile) return

    const params = new URLSearchParams(window.location.search)
    const isPwaLaunch =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      document.referrer.includes('android-app://') ||
      params.get('source') === 'pwa'

    if (!isPwaLaunch) return

    try {
      if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') return
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1')
    } catch {
      // Ignore storage access failures in restricted WebViews
    }

    setPhase('active')
    hideTimerRef.current = setTimeout(() => {
      dismissSplash()
    }, SPLASH_DURATION_MS)

    return clearTimers
  }, [clearTimers, dismissSplash])

  if (phase === 'idle') return null

  return (
    <div
      id="choutuppal-pwa-splash"
      className={phase === 'hiding' ? 'hide' : undefined}
      role="status"
      aria-label="Choutuppal App loading"
      onClick={dismissSplash}
    >
      <div className="cpwa-box">
        <div className="cpwa-glow" />
        <div className="cpwa-pin">
          {Array.from({ length: LAYER_COUNT }, (_, n) => (
            <i
              key={n}
              style={{
                transform: `translateZ(${n - (LAYER_COUNT - 1) / 2}px)`,
                filter: n > 0 && n < LAYER_COUNT - 1 ? 'brightness(.65)' : undefined,
              }}
            />
          ))}
          <b className="cpwa-shine" />
          <b className="cpwa-star" style={{ left: '14%', top: '14%' }} />
          <b className="cpwa-star" style={{ left: '86%', top: '14%', animationDelay: '.06s' }} />
          <b className="cpwa-star" style={{ left: '50%', top: '99%', animationDelay: '.12s' }} />
        </div>
      </div>
      <div className="cpwa-shadow" />
      <p className="cpwa-name">
        Choutuppal
        <br />
        App
      </p>
    </div>
  )
}
