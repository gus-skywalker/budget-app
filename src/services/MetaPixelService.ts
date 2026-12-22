/** Marketing-only Meta Pixel. Never queue visits before affirmative consent. */
import { captureMetaAttribution, clearMetaAttribution, readMetaAttribution } from './MetaAttribution'
import { reportLandingSignal, setMeasurementConsent } from './LandingMetrics'
export const META_PIXEL_ID = '2021779511930150'
const SCRIPT_ID = 'cobudget-meta-pixel'
const MARKETING_PATHS = new Set(['/', '/landing', '/para-casa', '/para-negocio'])

type Pixel = {
  (...args: unknown[]): void
  callMethod?: (...args: unknown[]) => void
  queue: unknown[][]
  push: Pixel
  loaded: boolean
  version: string
}
const pixelWindow = () => window as Window & { fbq?: Pixel; _fbq?: Pixel }

let consent = false
let path: string | null = null
let suspended = false
let initialized = false
let ready = false
let lastTrackedPath: string | null = null
let registrationEventId: string | null = null
let consentKnown = false
let consentSignal: 'marketing_granted' | 'marketing_denied' | 'marketing_unknown' = 'marketing_unknown'
let measurementGranted = false
const consentWaiters = new Set<() => void>()
const registrationWaiters = new Set<(sent: boolean) => void>()
const CONSENT_KEY = 'cobudget.meta.consentIds'
const checkoutConsentIds = new Map<string, string>()
const REVOKE_KEY = 'cobudget.meta.pendingRevocations'

function enabled() {
  return import.meta.env.VITE_META_TRACKING_ENABLED !== 'false'
    && ['cobudget.app', 'www.cobudget.app'].includes(window.location.hostname)
}

// Storage/browser restrictions must never prevent signup or checkout.
function stored(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function save(key: string, value: string | null) {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* optional */ }
}
function pendingRevocations(): string[] {
  try { const items = JSON.parse(stored(REVOKE_KEY) || '[]'); return Array.isArray(items) ? items : [] } catch { return [] }
}
export async function flushMetaConsentRevocations() {
  const base = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
  if (!base) return
  for (const id of pendingRevocations()) {
    try {
      const result = await fetch(`${base}/marketing/consent/revoke`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consentId: id }), keepalive: true, credentials: 'omit'
      })
      if (result.ok) save(REVOKE_KEY, JSON.stringify(pendingRevocations().filter(item => item !== id)))
    } catch { /* Retry next time preferences are read or checkout starts. */ }
  }
}

function readMetaCheckoutConsent(scope: string) {
  void flushMetaConsentRevocations()
  if (!consent || !enabled()) return undefined
  let id = checkoutConsentIds.get(scope)
  if (!id) {
    id = crypto.randomUUID()
    checkoutConsentIds.set(scope, id)
    let ids: string[] = []
    try { ids = JSON.parse(stored(CONSENT_KEY) || '[]') } catch { /* optional */ }
    save(CONSENT_KEY, JSON.stringify([...ids, id]))
  }
  return { consentId: id, granted: true, ...readMetaAttribution() }
}

export function getMetaCheckoutConsent(scope = 'default') {
  try { return readMetaCheckoutConsent(scope) } catch { return undefined }
}

const registrationPaths = new Set(['/oauth2/redirect', '/verify-email'])

export const trackMetaOAuthRegistration = (eventId: string) =>
  trackConfirmedRegistration(eventId, '/oauth2/redirect')

export const trackMetaEmailRegistration = (eventId: string) =>
  trackConfirmedRegistration(eventId, '/verify-email')

/** Only a server receipt for a confirmed account can trigger this event. */
async function trackConfirmedRegistration(eventId: string, expectedPath: string): Promise<boolean> {
  if (!enabled() || !/^[0-9a-f-]{36}$/i.test(eventId) || path !== expectedPath) return false
  if (!consentKnown) await new Promise<void>(resolve => {
    const done = () => { clearTimeout(timer); consentWaiters.delete(done); resolve() }
    const timer = setTimeout(done, 1000)
    consentWaiters.add(done)
  })
  if (!consent || path !== expectedPath || suspended || registrationEventId !== null) return false
  if (expectedPath === '/verify-email' && window.location.search) return false
  return new Promise<boolean>(resolve => {
    const done = (sent: boolean) => { clearTimeout(timer); registrationWaiters.delete(done); resolve(sent) }
    const timer = setTimeout(() => { registrationEventId = null; done(false) }, 1500)
    registrationWaiters.add(done)
    registrationEventId = eventId
    try { reconcile() } catch { registrationEventId = null; done(false) }
  })
}


function permitted() {
  return consent && !suspended && path !== null && MARKETING_PATHS.has(path) && enabled()
}

function reconcile() {
  const registrationAllowed = consent && enabled() && !suspended && registrationPaths.has(path || '') && registrationEventId !== null
  if (!permitted() && !registrationAllowed) {
    pixelWindow().fbq?.('consent', 'revoke')
    return
  }
  if (!initialized) {
    const target = pixelWindow()
    // Do not compete with a separately installed Pixel/tag manager.
    if (target.fbq || document.getElementById(SCRIPT_ID)) return
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) {
        // eslint-disable-next-line prefer-spread -- Preserve Meta's fbq receiver.
        fbq.callMethod.apply(fbq, args)
      } else fbq.queue.push(args)
    } as Pixel
    fbq.queue = []
    fbq.push = fbq
    fbq.loaded = true
    fbq.version = '2.0'
    target.fbq = fbq
    target._fbq = fbq
    initialized = true
    fbq('consent', 'revoke')
    fbq('set', 'autoConfig', false, META_PIXEL_ID)
    fbq('init', META_PIXEL_ID)

    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.async = true
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    script.referrerPolicy = 'strict-origin'
    script.onload = () => {
      ready = true
      reportLandingSignal('sdk_loaded')
      // Consent/route may have changed while the external script was loading.
      reconcile()
    }
    // A blocked script must not interfere with the app or queue PageView events.
    script.onerror = () => { ready = false; reportLandingSignal('sdk_failed') }
    document.head.appendChild(script)
  }
  if (!ready) return
  const fbq = pixelWindow().fbq!
  fbq('consent', 'grant')
  if (permitted() && lastTrackedPath !== path) {
    fbq('trackSingle', META_PIXEL_ID, 'PageView')
    reportLandingSignal('pageview_emitted')
    lastTrackedPath = path
  }
  if (registrationAllowed) {
    fbq('trackSingle', META_PIXEL_ID, 'CompleteRegistration', {}, { eventID: registrationEventId })
    registrationEventId = null
    registrationWaiters.forEach(done => done(true))
    fbq('consent', 'revoke')
  }
}

/** Purpose 5 is marketing. Missing/legacy preferences never imply consent. */
export function updateMetaPixelConsent(preference?: { purposes?: Record<string, boolean> }) {
  consentKnown = true
  consent = preference?.purposes?.['5'] === true
  consentSignal = consent ? 'marketing_granted' : preference?.purposes?.['5'] === false ? 'marketing_denied' : 'marketing_unknown'
  measurementGranted = preference?.purposes?.['4'] === true
  setMeasurementConsent(measurementGranted)
  reportLandingSignal(consentSignal)
  if (measurementGranted) reportLandingSignal('measurement_granted')
  if (consent && enabled() && path !== null && MARKETING_PATHS.has(path)) captureMetaAttribution()
  if (!consent) {
    clearMetaAttribution()
    registrationEventId = null
    registrationWaiters.forEach(done => done(false))
    let ids: string[] = []
    try { ids = JSON.parse(stored(CONSENT_KEY) || '[]') } catch { /* optional */ }
    if (ids.length) save(REVOKE_KEY, JSON.stringify([...new Set([...pendingRevocations(), ...ids])]))
    save(CONSENT_KEY, null)
    checkoutConsentIds.clear()
  }
  consentWaiters.forEach(done => done())
  void flushMetaConsentRevocations()
  reconcile()
}

/** Called before routing changes the URL, including navigation to private screens. */
export function pauseMetaPixel() {
  suspended = true
  pixelWindow().fbq?.('consent', 'revoke')
}

export function trackMetaPixelPage(nextPath: string) {
  if (nextPath !== path) lastTrackedPath = null
  if (nextPath !== path) {
    registrationEventId = null
    registrationWaiters.forEach(done => done(false))
  }
  path = nextPath
  suspended = false
  // Existing preferences may be read before the router starts operational sampling.
  if (MARKETING_PATHS.has(nextPath)) {
    reportLandingSignal(consentSignal)
    if (measurementGranted) reportLandingSignal('measurement_granted')
  }
  if (consent && enabled() && MARKETING_PATHS.has(nextPath)) captureMetaAttribution()
  reconcile()
}
