/** First-party operational counters. No cookies, IDs, query strings, referrers or user data. */
const paths = new Set(['/', '/landing', '/para-casa', '/para-negocio'])
export type LandingSignal = 'rendered' | 'marketing_granted' | 'marketing_denied' | 'marketing_unknown' | 'measurement_granted'
  | 'sdk_loaded' | 'sdk_failed' | 'pageview_emitted' | 'fcp' | 'lcp'
let currentPath: string | null = null
let generation = 0
const emitted = new Set<string>()
let stopVitals: (() => void) | undefined

function observeVitals() {
  if (typeof PerformanceObserver === 'undefined' || document.visibilityState === 'hidden') return
  let lcp: number | undefined
  const observers: PerformanceObserver[] = []
  const finish = () => {
    if (lcp !== undefined) reportLandingSignal('lcp', lcp)
    observers.forEach(observer => observer.disconnect())
    window.removeEventListener('pagehide', finish)
    document.removeEventListener('visibilitychange', hidden)
    window.removeEventListener('pointerdown', finish, true)
    window.removeEventListener('keydown', finish, true)
  }
  const hidden = () => { if (document.visibilityState === 'hidden') finish() }
  for (const type of ['paint', 'largest-contentful-paint']) {
    try {
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'paint' && entry.name === 'first-contentful-paint') reportLandingSignal('fcp', entry.startTime)
          if (entry.entryType === 'largest-contentful-paint') lcp = entry.startTime
        }
      })
      observer.observe({ type, buffered: true }); observers.push(observer)
    } catch { /* Older browsers may support only one of the entry types. */ }
  }
  window.addEventListener('pagehide', finish, { once: true })
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('pointerdown', finish, { once: true, capture: true })
  window.addEventListener('keydown', finish, { once: true, capture: true })
  stopVitals = finish
}

export function reportLandingSignal(event: LandingSignal, durationMs?: number) {
  if (!currentPath || !paths.has(currentPath) || emitted.has(event)) return
  if (!['cobudget.app', 'www.cobudget.app'].includes(window.location.hostname)) return
  const base = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
  if (!base || import.meta.env.VITE_LANDING_METRICS_ENABLED === 'false') return
  emitted.add(event)
  const body = JSON.stringify({ route: currentPath, event,
    durationMs: durationMs === undefined ? undefined : Math.max(0, Math.min(120000, Math.round(durationMs))) })
  void fetch(`${base}/marketing/landing-signal`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body,
    credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true
  }).catch(() => { /* Never interrupt the page or retry/duplicate operational samples. */ })
}

export function observeLandingRender(path: string, afterRender: (callback: () => void) => void) {
  stopVitals?.(); stopVitals = undefined
  const version = ++generation
  currentPath = paths.has(path) ? path : null
  emitted.clear()
  if (!currentPath) return
  if (version === 1) observeVitals()
  // Router's afterEach precedes the Vue DOM update. Capture a visible frame, not merely HTML arrival.
  afterRender(() => {
    if (generation !== version) return
    const initiallyHidden = document.visibilityState === 'hidden'
    const sample = () => {
      if (generation !== version || document.visibilityState === 'hidden') return
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
      // Only first document navigation has a meaningful navigation-to-render duration.
      reportLandingSignal('rendered', navigation && version === 1 && !initiallyHidden ? performance.now() : undefined)
    }
    if (document.visibilityState === 'hidden') {
      document.addEventListener('visibilitychange', sample, { once: true })
    } else requestAnimationFrame(sample)
  })
}
