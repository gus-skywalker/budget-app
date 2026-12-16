/** Marketing-only Meta Pixel. Never queue visits before affirmative consent. */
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
  const cookie = (name: string) => document.cookie.split('; ').find(item => item.startsWith(`${name}=`))?.slice(name.length + 1)
  return { consentId: id, granted: true, fbp: cookie('_fbp'), fbc: cookie('_fbc') }
}

export function getMetaCheckoutConsent(scope = 'default') {
  try { return readMetaCheckoutConsent(scope) } catch { return undefined }
}

/** Call only after the signup API has confirmed creation (201), never on a click. */
export function trackMetaRegistration() {
  if (!consent || !enabled() || path !== '/login' || suspended) return
  try {
    registrationEventId = crypto.randomUUID()
    reconcile()
  } catch { /* Marketing must never turn a confirmed signup into an error. */ }
}


function permitted() {
  return consent && !suspended && path !== null && MARKETING_PATHS.has(path) && enabled()
}

function reconcile() {
  const registrationAllowed = consent && enabled() && !suspended && path === '/login' && registrationEventId !== null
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
      // Consent/route may have changed while the external script was loading.
      reconcile()
    }
    // A blocked script must not interfere with the app or queue PageView events.
    script.onerror = () => { ready = false }
    document.head.appendChild(script)
  }
  if (!ready) return
  const fbq = pixelWindow().fbq!
  fbq('consent', 'grant')
  if (permitted() && lastTrackedPath !== path) {
    fbq('trackSingle', META_PIXEL_ID, 'PageView')
    lastTrackedPath = path
  }
  if (registrationAllowed) {
    fbq('trackSingle', META_PIXEL_ID, 'CompleteRegistration', {}, { eventID: registrationEventId })
    registrationEventId = null
    fbq('consent', 'revoke')
  }
}

/** Purpose 5 is marketing. Missing/legacy preferences never imply consent. */
export function updateMetaPixelConsent(preference?: { purposes?: Record<string, boolean> }) {
  consent = preference?.purposes?.['5'] === true
  if (!consent) {
    registrationEventId = null
    let ids: string[] = []
    try { ids = JSON.parse(stored(CONSENT_KEY) || '[]') } catch { /* optional */ }
    if (ids.length) save(REVOKE_KEY, JSON.stringify([...new Set([...pendingRevocations(), ...ids])]))
    save(CONSENT_KEY, null)
    checkoutConsentIds.clear()
  }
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
  if (nextPath !== '/login') registrationEventId = null
  path = nextPath
  suspended = false
  reconcile()
}
