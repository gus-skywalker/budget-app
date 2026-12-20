/** Capture only after purpose-5 consent, from public URLs. Never retain pre-consent history. */
const KEY = 'cobudget.meta.attribution'
const MAX_AGE = 90 * 24 * 60 * 60 * 1000
type Attribution = { capturedAt: number; fbc?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string; utmContent?: string }
let memory: Attribution | undefined
const cookie = (name: string) => document.cookie.split('; ').find(item => item.startsWith(`${name}=`))?.slice(name.length + 1)
const validCookie = (value?: string, max = 512) => value && value.length <= max && /^fb\.\d+\.\d+\.[A-Za-z0-9_.-]+$/.test(value) ? value : undefined

export function clearMetaAttribution() {
  memory = undefined
  try { localStorage.removeItem(KEY) } catch { /* Optional storage. */ }
}

function read(): Attribution | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null') as Attribution | null
    if (saved && Number.isFinite(saved.capturedAt)) memory = saved
  } catch { /* Storage can be blocked. */ }
  if (memory && (memory.capturedAt > Date.now() || Date.now() - memory.capturedAt > MAX_AGE)) clearMetaAttribution()
  return memory
}

export function captureMetaAttribution() {
  const prior = read()
  const params = new URLSearchParams(window.location.search)
  const click = params.get('fbclid')
  const fbc = click && /^[A-Za-z0-9_.-]{1,450}$/.test(click)
    ? prior?.fbc?.split('.').slice(3).join('.') === click ? prior.fbc : `fb.1.${Date.now()}.${click}`
    : validCookie(cookie('_fbc')) || prior?.fbc
  const next: Attribution = { ...prior, capturedAt: prior?.capturedAt || Date.now(), fbc }
  const mapping = { utm_source: 'utmSource', utm_medium: 'utmMedium', utm_campaign: 'utmCampaign', utm_content: 'utmContent' } as const
  for (const [query, field] of Object.entries(mapping)) {
    const value = params.get(query)
    if (value && /^[A-Za-z0-9_ .-]{1,100}$/.test(value)) next[field] = value
  }
  if (fbc !== prior?.fbc) next.capturedAt = Date.now()
  memory = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* In-memory continuity only. */ }
}

export function readMetaAttribution() {
  const saved = read()
  const code = (value?: string) => value && /^[A-Za-z0-9_ .-]{1,100}$/.test(value) ? value : undefined
  return { fbp: validCookie(cookie('_fbp'), 255), fbc: validCookie(saved?.fbc) || validCookie(cookie('_fbc')),
    utmSource: code(saved?.utmSource), utmMedium: code(saved?.utmMedium),
    utmCampaign: code(saved?.utmCampaign), utmContent: code(saved?.utmContent) }
}
