'use client'

import { useCallback, useEffect, useState } from 'react'
import './pwa-splash.css'

const LAYER_COUNT = 16
const FADE_OUT_MS = 250

declare global {
  interface Window {
    __choutuppalSplashDismiss?: () => void
  }
}

/**
 * Renders the SSR-ready 2s CSS 3D Choutuppal App launch splash.
 * Visibility is gated synchronously before first paint by the <head> script via
 * `html[data-pwa-splash="1"]` so the website never flashes before the splash starts.
 */
export function PWASplash() {
  const [hiding, setHiding] = useState(false)

  const dismissNow = useCallback(() => {
    setHiding(true)
    if (typeof window !== 'undefined' && window.__choutuppalSplashDismiss) {
      window.__choutuppalSplashDismiss()
      return
    }
    setTimeout(() => {
      if (typeof document !== 'undefined') {
        document.documentElement.removeAttribute('data-pwa-splash')
      }
    }, FADE_OUT_MS)
  }, [])

  useEffect(() => {
    const onDismissEvent = () => setHiding(true)
    window.addEventListener('choutuppal:splash-hiding', onDismissEvent)
    return () => window.removeEventListener('choutuppal:splash-hiding', onDismissEvent)
  }, [])

  return (
    <div
      id="choutuppal-pwa-splash"
      className={hiding ? 'hide' : undefined}
      role="status"
      aria-label="Choutuppal App loading"
      onClick={dismissNow}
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
