'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  Download,
  X,
  MapPin,
  Bell,
  HardDrive,
  CheckCircle2,
  Shield,
  Share,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react'
import { APP_PWA_CONFIG, detectAppFlavor, detectAppFlavorFromHost } from '@/lib/pwa-apps'

export function PWAController() {
  const pathname = usePathname()
  const [hostname, setHostname] = useState('')
  const flavor = detectAppFlavor(pathname, hostname)
  const isCrmRoute = flavor === 'crm'
  const isAdminRoute = flavor === 'admin'
  const isDashboardRoute = flavor === 'dashboard'
  const appConfig = APP_PWA_CONFIG[flavor]

  const deferredPromptRef = useRef<any>(null)
  const [hasDeferredPrompt, setHasDeferredPrompt] = useState(false)
  const [isStandalone, setIsStandalone] = useState(false)
  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [showSeparateGuideModal, setShowSeparateGuideModal] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)
  const [showIOSPrompt, setShowIOSPrompt] = useState(false)
  const [showPermissionsModal, setShowPermissionsModal] = useState(false)

  // Permissions Status
  const [locationGranted, setLocationGranted] = useState(false)
  const [notificationsGranted, setNotificationsGranted] = useState(false)
  const [storageGranted, setStorageGranted] = useState(false)
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setHostname(window.location.hostname)
    }

    const isStandaloneMode =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      document.referrer.includes('android-app://')

    setIsStandalone(isStandaloneMode)

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      deferredPromptRef.current = e
      setHasDeferredPrompt(true)

      const dismissedTime = localStorage.getItem('cpl_pwa_install_dismissed')
      if (dismissedTime && Date.now() - parseInt(dismissedTime, 10) < 24 * 60 * 60 * 1000) {
        return
      }
      setShowInstallBanner(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    const handleManualInstallRequest = async () => {
      const promptEvent = deferredPromptRef.current
      if (promptEvent) {
        try {
          promptEvent.prompt()
          const { outcome } = await promptEvent.userChoice
          if (outcome === 'accepted') {
            setShowInstallBanner(false)
            deferredPromptRef.current = null
            setHasDeferredPrompt(false)
          }
          return
        } catch {
          // Fall through to Separate App Install Guide
        }
      }
      setShowSeparateGuideModal(true)
    }

    window.addEventListener('crm-request-pwa-install', handleManualInstallRequest)
    window.addEventListener('app-request-pwa-install', handleManualInstallRequest)

    // Detect iOS Safari
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
    if (isIOS && isSafari && !isStandaloneMode) {
      const iosDismissed = localStorage.getItem('cpl_pwa_ios_dismissed')
      if (!iosDismissed || Date.now() - parseInt(iosDismissed, 10) > 48 * 60 * 60 * 1000) {
        setShowIOSPrompt(true)
      }
    }

    if ('permissions' in navigator) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((res) => setLocationGranted(res.state === 'granted'))
        .catch(() => {})

      if ('Notification' in window) {
        setNotificationsGranted(Notification.permission === 'granted')
      }
    }

    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then((isPersisted) => setStorageGranted(isPersisted))
    }

    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {})
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('crm-request-pwa-install', handleManualInstallRequest)
      window.removeEventListener('app-request-pwa-install', handleManualInstallRequest)
    }
  }, [])

  // Reactively sync manifest <link> & scoped Service Worker whenever route or host changes
  useEffect(() => {
    if (typeof window === 'undefined') return
    const hostFlavor = detectAppFlavorFromHost(window.location.hostname)
    const activeFlavor = detectAppFlavor(pathname, window.location.hostname)

    const targetManifestHref =
      hostFlavor !== 'public'
        ? '/manifest.webmanifest'
        : activeFlavor === 'crm'
          ? '/crm/manifest.webmanifest'
          : activeFlavor === 'admin'
            ? '/admin/manifest.webmanifest'
            : activeFlavor === 'dashboard'
              ? '/dashboard/manifest.webmanifest'
              : '/manifest.webmanifest'

    let manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null
    if (!manifestLink) {
      manifestLink = document.createElement('link')
      manifestLink.rel = 'manifest'
      document.head.appendChild(manifestLink)
    }
    if (manifestLink.getAttribute('href') !== targetManifestHref) {
      manifestLink.setAttribute('href', targetManifestHref)
    }

    if ('serviceWorker' in navigator && process.env.NODE_ENV !== 'development') {
      const swUrl =
        hostFlavor !== 'public'
          ? '/sw.js'
          : activeFlavor === 'crm'
            ? '/crm/sw.js'
            : activeFlavor === 'admin'
              ? '/admin/sw.js'
              : activeFlavor === 'dashboard'
                ? '/dashboard/sw.js'
                : '/sw.js'

      const swScope =
        hostFlavor !== 'public'
          ? '/'
          : activeFlavor === 'public'
            ? '/'
            : `/${activeFlavor}/`

      navigator.serviceWorker
        .register(swUrl, { scope: swScope })
        .then((reg) => {
          reg.onupdatefound = () => {
            const installing = reg.installing
            if (installing) {
              installing.onstatechange = () => {
                if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                  console.log('[PWA] New version ready:', swUrl)
                }
              }
            }
          }
        })
        .catch((err) => console.warn('[PWA SW] Registration failed:', err))
    }
  }, [pathname])

  const handleInstallClick = async () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          localStorage.setItem('cpl_user_lat', pos.coords.latitude.toString())
          localStorage.setItem('cpl_user_lng', pos.coords.longitude.toString())
        },
        () => {},
        { timeout: 5000 }
      )
    }

    const promptEvent = deferredPromptRef.current
    if (!promptEvent) {
      setShowSeparateGuideModal(true)
      return
    }
    promptEvent.prompt()
    const { outcome } = await promptEvent.userChoice
    if (outcome === 'accepted') {
      setShowInstallBanner(false)
      setShowPermissionsModal(true)
    }
    deferredPromptRef.current = null
    setHasDeferredPrompt(false)
  }

  const dismissInstallBanner = () => {
    setShowInstallBanner(false)
    localStorage.setItem('cpl_pwa_install_dismissed', Date.now().toString())
  }

  const dismissIOSPrompt = () => {
    setShowIOSPrompt(false)
    localStorage.setItem('cpl_pwa_ios_dismissed', Date.now().toString())
  }

  const handleCopyDirectUrl = () => {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}${appConfig.defaultEntryPath}`
    navigator.clipboard?.writeText(url).catch(() => {})
    setCopiedUrl(true)
    setTimeout(() => setCopiedUrl(false), 2000)
  }

  const handleGrantAllPermissions = async () => {
    setIsRequestingPermissions(true)

    if ('geolocation' in navigator) {
      try {
        await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setLocationGranted(true)
              localStorage.setItem('cpl_user_lat', pos.coords.latitude.toString())
              localStorage.setItem('cpl_user_lng', pos.coords.longitude.toString())
              resolve(pos)
            },
            () => resolve(null),
            { timeout: 8000 }
          )
        })
      } catch (_) {}
    }

    if ('Notification' in window && Notification.permission !== 'granted') {
      try {
        const perm = await Notification.requestPermission()
        setNotificationsGranted(perm === 'granted')
      } catch (_) {}
    }

    if (navigator.storage && navigator.storage.persist) {
      try {
        const isPersisted = await navigator.storage.persist()
        setStorageGranted(isPersisted)
      } catch (_) {}
    }

    localStorage.setItem('cpl_permissions_prompted', 'true')
    setIsRequestingPermissions(false)
    setShowPermissionsModal(false)
  }

  const handleSkipPermissions = () => {
    localStorage.setItem('cpl_permissions_prompted', 'true')
    setShowPermissionsModal(false)
  }

  // Hide floating install banners on dedicated login pages or active CRM chat view on mobile
  if (pathname === '/crm/login' || pathname === '/admin/login' || pathname === '/login') {
    return null
  }

  const directAppUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${appConfig.defaultEntryPath}` : appConfig.defaultEntryPath

  return (
    <>
      {/* 1. Floating Install Banner */}
      {showInstallBanner && !isStandalone && !pathname?.startsWith('/crm/inbox') && (
        <div className="fixed bottom-20 left-3 right-3 md:bottom-6 md:left-4 md:right-4 z-50 max-w-md mx-auto animate-in slide-in-from-bottom duration-300 print:hidden">
          <div className="bg-slate-950/95 backdrop-blur-md text-white rounded-2xl p-3.5 shadow-2xl border border-blue-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white p-1 shrink-0 shadow-md overflow-hidden">
                <Image
                  src={appConfig.icon192}
                  alt={appConfig.title}
                  width={44}
                  height={44}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-xs font-black tracking-tight text-white truncate">
                    {appConfig.title}
                  </h4>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                      isCrmRoute
                        ? 'bg-emerald-500 text-white'
                        : isAdminRoute || isDashboardRoute
                          ? 'bg-blue-600 text-white'
                          : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {appConfig.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 truncate mt-0.5">{appConfig.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleInstallClick}
                className={`px-3.5 py-2 rounded-xl text-white font-bold text-xs shadow-md active:scale-95 transition-all flex items-center gap-1.5 ${
                  isCrmRoute
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-blue-600/30'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                {isCrmRoute || isAdminRoute || isDashboardRoute ? 'Install' : 'ఇన్‌స్టాల్'}
              </button>
              <button
                onClick={dismissInstallBanner}
                className="p-1.5 text-slate-400 hover:text-white transition-colors"
                aria-label="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Separate Home Screen App Guide Modal (Solves Android "Already Choutuppal App Installed") */}
      {showSeparateGuideModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSeparateGuideModal(false)
          }}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200 print:hidden"
        >
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 p-1 shrink-0 overflow-hidden shadow-sm">
                  <Image
                    src={appConfig.icon192}
                    alt={appConfig.title}
                    width={48}
                    height={48}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Install Separate {appConfig.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Home screen par alag app icon kaise lagayein
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSeparateGuideModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {hasDeferredPrompt && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm"
              >
                <Download className="w-4 h-4" />
                Install {appConfig.title} Now
              </button>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-[11px] text-amber-950 space-y-1 leading-relaxed">
              <p className="font-bold">“Already Choutuppal App hai” kyun aata hai?</p>
              <p>
                Android Chrome ek hi domain par sirf 1 main WebAPK app allow karta hai. Jab <strong>Choutuppal App</strong> installed hota hai, toh browser <em>Install app</em> par usi ko open karta hai.
              </p>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] grid place-items-center font-black">1</span>
                  Abhi Alag App Icon Banayein (Create Shortcut)
                </p>
                <p className="text-[11px] leading-relaxed">
                  Chrome menu (<strong className="font-mono">⋮</strong>) dabayein → <strong>Add to home screen</strong> → <strong className="text-emerald-700">Create shortcut</strong> chunein (<em>Install</em> nahi). Isse <strong>{appConfig.title}</strong> alag badge icon ke saath Home Screen par direct khulega!
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-1.5">
                <p className="font-extrabold text-blue-950 flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-blue-700 text-white text-[10px] grid place-items-center font-black">2</span>
                  100% Alag Android APKs (Subdomain Ready)
                </p>
                <p className="text-[11px] text-blue-900 leading-relaxed">
                  Vercel Domains me <code className="bg-white px-1 rounded">admin.</code>, <code className="bg-white px-1 rounded">crm.</code> aur <code className="bg-white px-1 rounded">my.</code> subdomain add karne par teeno ke alag-alag standalone APKs seedha install honge!
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <div className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-[11px] font-mono text-slate-700 truncate">
                {directAppUrl}
              </div>
              <button
                type="button"
                onClick={handleCopyDirectUrl}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? 'Copied' : 'Copy'}
              </button>
              <a
                href={appConfig.defaultEntryPath}
                className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 shrink-0"
                title="Open App URL"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 3. iOS Safari Add to Home Screen Tip */}
      {showIOSPrompt && !isStandalone && (
        <div className="fixed bottom-20 left-3 right-3 md:bottom-6 md:left-4 md:right-4 z-50 max-w-sm mx-auto animate-in slide-in-from-bottom duration-300 print:hidden">
          <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl p-3.5 shadow-2xl border border-slate-700 text-xs flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Smartphone className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">
                  {isCrmRoute
                    ? 'Install Choutuppal CRM on iPhone:'
                    : isAdminRoute
                      ? 'Install Choutuppal Admin on iPhone:'
                      : isDashboardRoute
                        ? 'Install My Choutuppal on iPhone:'
                        : 'ఐఫోన్‌లో యాప్ ఇన్‌స్టాల్ చేసుకోండి:'}
                </p>
                <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                  {isCrmRoute || isAdminRoute || isDashboardRoute ? 'Tap ' : 'క్రింది '}
                  <Share className="w-3.5 h-3.5 inline mx-0.5 text-blue-400" /> Share{' '}
                  <span className="font-semibold text-amber-400">Add to Home Screen</span>{' '}
                  {isCrmRoute || isAdminRoute || isDashboardRoute
                    ? 'to open this dashboard directly.'
                    : 'ఎంచుకోండి.'}
                </p>
              </div>
            </div>
            <button
              onClick={dismissIOSPrompt}
              className="p-1 text-slate-400 hover:text-white"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 4. Permissions & Offline Cache Modal */}
      {showPermissionsModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPermissionsModal(false)
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200 print:hidden"
        >
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 relative overflow-hidden max-h-[88vh] overflow-y-auto">
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-500" />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 grid place-items-center text-blue-700">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">యాప్ ఫీచర్స్ & అనుమతులు</h3>
                  <p className="text-[11px] text-slate-500">సులభమైన మరియు వేగవంతమైన అనుభవం కోసం</p>
                </div>
              </div>
              <button
                onClick={handleSkipPermissions}
                className="text-slate-400 hover:text-slate-700 p-1"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <div className="p-3 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-100/70 text-blue-700 grid place-items-center shrink-0 mt-0.5">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900">స్థానిక లొకేషన్ (Location)</p>
                    {locationGranted && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    చౌటుప్పల్ టౌన్ మరియు మీ సమీపంలోని షాపులు, సర్వీసులు & ఆటోలను తక్షణమే కనుగొనడానికి.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-100/70 text-amber-700 grid place-items-center shrink-0 mt-0.5">
                  <Bell className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900">నోటిఫికేషన్లు & ఆఫర్లు (Alerts)</p>
                    {notificationsGranted && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    రోజూ స్థానిక దుకాణాల ప్రత్యేక డిస్కౌంట్లు మరియు అత్యవసర హెచ్చరికలను అందుకోవడానికి.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-100/70 text-emerald-700 grid place-items-center shrink-0 mt-0.5">
                  <HardDrive className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-900">ఆఫ్‌లైన్ క్యాష్ & డేటా ఆదా (Offline Save)</p>
                    {storageGranted && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    ఒకసారి బ్రౌజ్ చేసిన ఫోటోలు మీ ఫోన్‌లో సేవ్ అవుతాయి. నెట్ లేకపోయినా యాప్ పనిచేస్తుంది!
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={handleGrantAllPermissions}
                disabled={isRequestingPermissions}
                className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white font-bold text-xs shadow-lg shadow-blue-700/20 hover:from-blue-800 hover:to-indigo-800 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isRequestingPermissions ? 'అనుమతిస్తున్నారు...' : 'అన్నింటినీ ప్రారంభించండి (Allow All)'}
              </button>
              <button
                onClick={handleSkipPermissions}
                className="w-full py-2 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition-colors"
              >
                తర్వాత చేస్తాను (Later)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
