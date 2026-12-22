import { beforeEach, describe, expect, it, vi } from 'vitest'
const accept = { purposes: { '5': true } }
const pixel = () => (window as any).fbq
const views = () => pixel()?.queue.filter((call: unknown[]) => call[0] === 'trackSingle' && call[2] === 'PageView') || []
const script = () => document.getElementById('cobudget-meta-pixel')!
beforeEach(() => {
  vi.resetModules()
  vi.unstubAllEnvs()
  localStorage.clear()
  vi.stubGlobal('location', new URL('https://cobudget.app/para-casa'))
  delete (window as any).fbq
  delete (window as any)._fbq
  document.head.innerHTML = ''
})
describe('marketing Pixel consent and route boundaries', () => {
  it.each([
    { preference: { purposes: { '5': true, '4': true } }, signal: 'marketing_granted' },
    { preference: { purposes: { '5': false, '4': false } }, signal: 'marketing_denied' },
    { preference: undefined, signal: 'marketing_unknown' }
  ])('counts restored $signal on each public navigation even when read before routing', async ({ preference, signal }) => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.cobudget.app/api')
    const send = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', send)
    const s = await import('../MetaPixelService')
    const metrics = await import('../LandingMetrics')
    s.updateMetaPixelConsent(preference)
    expect(send).not.toHaveBeenCalled()
    for (const route of ['/', '/para-casa']) {
      metrics.observeLandingRender(route, callback => callback())
      s.trackMetaPixelPage(route)
    }
    const bodies = send.mock.calls.map(([, options]) => JSON.parse(options.body))
    expect(bodies.filter(body => body.event === signal)).toEqual([
      { route: '/', event: signal }, { route: '/para-casa', event: signal }
    ])
    expect(bodies.filter(body => body.event === 'measurement_granted')).toHaveLength(signal === 'marketing_granted' ? 2 : 0)
    metrics.observeLandingRender('/transactions', callback => callback())
  })
  it('does not load for missing, rejected, or unrelated consent', async () => {
    const s = await import('../MetaPixelService')
    s.trackMetaPixelPage('/para-casa')
    s.updateMetaPixelConsent()
    s.updateMetaPixelConsent({ purposes: { '4': true, '5': false } })
    expect(document.querySelector('[src*="fbevents.js"]')).toBeNull()
    expect(pixel()).toBeUndefined()
  })
  it('loads once after consent, disables automatic collection and deduplicates callbacks', async () => {
    const s = await import('../MetaPixelService')
    s.trackMetaPixelPage('/para-casa')
    s.updateMetaPixelConsent(accept)
    expect(views()).toHaveLength(0)
    script().dispatchEvent(new Event('load'))
    s.updateMetaPixelConsent(accept)
    s.trackMetaPixelPage('/para-casa')
    expect(views()).toEqual([['trackSingle', '2021779511930150', 'PageView']])
    expect(pixel().queue).toContainEqual(['set', 'autoConfig', false, '2021779511930150'])
    expect(document.querySelectorAll('[src*="fbevents.js"]')).toHaveLength(1)
  })
  it('tracks public SPA visits but excludes internal, auth, checkout and shared links', async () => {
    const s = await import('../MetaPixelService')
    s.trackMetaPixelPage('/')
    s.updateMetaPixelConsent(accept)
    script().dispatchEvent(new Event('load'))
    s.pauseMetaPixel()
    s.trackMetaPixelPage('/para-casa')
    expect(views()).toHaveLength(2)
    for (const path of ['/dashboard', '/login', '/checkout', '/subscription/success', '/decisions/secret', '/blog']) {
      s.pauseMetaPixel()
      s.trackMetaPixelPage(path)
      expect(pixel().queue.at(-1)).toEqual(['consent', 'revoke'])
    }
    expect(views()).toHaveLength(2)
    s.trackMetaPixelPage('/para-negocio')
    expect(views()).toHaveLength(3)
  })
  it('never loads on an internal page after consent', async () => {
    const s = await import('../MetaPixelService')
    s.trackMetaPixelPage('/transactions')
    s.updateMetaPixelConsent(accept)
    expect(pixel()).toBeUndefined()
  })
  it('does not replay visits after withdrawal while loading', async () => {
    const s = await import('../MetaPixelService')
    s.trackMetaPixelPage('/para-casa')
    s.updateMetaPixelConsent(accept)
    s.updateMetaPixelConsent({ purposes: { '5': false } })
    script().dispatchEvent(new Event('load'))
    s.trackMetaPixelPage('/para-negocio')
    expect(views()).toHaveLength(0)
    s.updateMetaPixelConsent(accept)
    expect(views()).toHaveLength(1)
  })
  it('rechecks route when loading finishes during navigation', async () => {
    const s = await import('../MetaPixelService')
    s.trackMetaPixelPage('/para-casa')
    s.updateMetaPixelConsent(accept)
    s.pauseMetaPixel()
    s.updateMetaPixelConsent(accept)
    script().dispatchEvent(new Event('load'))
    expect(views()).toHaveLength(0)
    s.trackMetaPixelPage('/accounts')
    expect(views()).toHaveLength(0)
  })
  it('fails closed for blocked scripts and non-production hosts', async () => {
    const s = await import('../MetaPixelService')
    s.trackMetaPixelPage('/para-casa')
    s.updateMetaPixelConsent(accept)
    script().dispatchEvent(new Event('error'))
    s.trackMetaPixelPage('/para-negocio')
    expect(views()).toHaveLength(0)
    vi.stubGlobal('location', new URL('http://localhost:5173/'))
    s.trackMetaPixelPage('/')
    expect(pixel().queue.at(-1)).toEqual(['consent', 'revoke'])
  })
  it('emits only an authoritative email confirmation receipt from a sanitized page', async () => {
    const s = await import('../MetaPixelService')
    const receipt = '12345678-1234-4234-8234-123456789012'
    s.updateMetaPixelConsent(accept)
    s.trackMetaPixelPage('/login')
    expect(await s.trackMetaEmailRegistration(receipt)).toBe(false)
    s.trackMetaPixelPage('/verify-email')
    vi.stubGlobal('location', new URL('https://cobudget.app/verify-email?token=private'))
    expect(await s.trackMetaEmailRegistration(receipt)).toBe(false)
    expect(pixel()).toBeUndefined()
    vi.stubGlobal('location', new URL('https://cobudget.app/verify-email'))
    const emitted = s.trackMetaEmailRegistration(receipt)
    script().dispatchEvent(new Event('load'))
    expect(await emitted).toBe(true)
    const registrations = pixel().queue.filter((call: unknown[]) => call[2] === 'CompleteRegistration')
    expect(registrations).toHaveLength(1)
    expect(registrations[0][4].eventID).toBe(receipt)
    expect(views()).toHaveLength(0)
    expect(pixel().queue.at(-1)).toEqual(['consent', 'revoke'])
  })
  it('attaches only consented pseudonymous attribution and retries withdrawal after failure', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.cobudget.app/api')
    const send = vi.fn().mockResolvedValue({ ok: false })
    vi.stubGlobal('fetch', send)
    const s = await import('../MetaPixelService')
    expect(s.getMetaCheckoutConsent()).toBeUndefined()
    s.updateMetaPixelConsent(accept)
    const context = s.getMetaCheckoutConsent()!
    expect(context.granted).toBe(true)
    expect(s.getMetaCheckoutConsent()?.consentId).toEqual(context.consentId)
    s.updateMetaPixelConsent({ purposes: { '5': false } })
    await s.flushMetaConsentRevocations()
    expect(send).toHaveBeenCalledWith('https://api.cobudget.app/api/marketing/consent/revoke', expect.objectContaining({
      method: 'POST', body: JSON.stringify({ consentId: context.consentId }), credentials: 'omit'
    }))
    expect(JSON.parse(localStorage.getItem('cobudget.meta.pendingRevocations')!)).toContain(context.consentId)
    send.mockResolvedValue({ ok: true })
    await s.flushMetaConsentRevocations()
    expect(JSON.parse(localStorage.getItem('cobudget.meta.pendingRevocations')!)).toEqual([])
    expect(s.getMetaCheckoutConsent()).toBeUndefined()
  })
  it('disables all browser events and checkout attribution using one build flag', async () => {
    vi.stubEnv('VITE_META_TRACKING_ENABLED', 'false')
    const s = await import('../MetaPixelService')
    s.updateMetaPixelConsent(accept)
    s.trackMetaPixelPage('/para-casa')
    expect(pixel()).toBeUndefined()
    expect(s.getMetaCheckoutConsent()).toBeUndefined()
    s.trackMetaPixelPage('/verify-email')
    expect(await s.trackMetaEmailRegistration('12345678-1234-4234-8234-123456789012')).toBe(false)
    expect(pixel()).toBeUndefined()
  })

  it('keeps distinct consent bindings for separate billing accounts and withdraws all of them', async () => {
    const s = await import('../MetaPixelService')
    s.updateMetaPixelConsent(accept)
    const first = s.getMetaCheckoutConsent('account-1')!
    const second = s.getMetaCheckoutConsent('account-2')!
    expect(first.consentId).not.toEqual(second.consentId)
    expect(s.getMetaCheckoutConsent('account-1')?.consentId).toEqual(first.consentId)
    s.updateMetaPixelConsent({ purposes: { '5': false } })
    expect(JSON.parse(localStorage.getItem('cobudget.meta.pendingRevocations')!)).toEqual(expect.arrayContaining([first.consentId, second.consentId]))
  })

})

describe('authoritative OAuth creation receipt', () => {
  it('emits one registration on the sanitized OAuth callback, never a PageView', async () => {
    const s=await import('../MetaPixelService')
    s.trackMetaPixelPage('/oauth2/redirect');s.updateMetaPixelConsent(accept)
    const eventId='12345678-1234-4234-8234-123456789012'
    const sent=s.trackMetaOAuthRegistration(eventId)
    script().dispatchEvent(new Event('load'))
    expect(await sent).toBe(true)
    const calls=pixel().queue.filter((call:unknown[])=>call[2]==='CompleteRegistration')
    expect(calls).toHaveLength(1);expect(calls[0][4]).toEqual({eventID:eventId});expect(views()).toHaveLength(0)
  })
  it('does not turn a normal login or an unconsented receipt into a registration', async()=>{
    const s=await import('../MetaPixelService');s.trackMetaPixelPage('/oauth2/redirect');s.updateMetaPixelConsent({purposes:{'5':false}})
    expect(await s.trackMetaOAuthRegistration('12345678-1234-4234-8234-123456789012')).toBe(false);expect(pixel()).toBeUndefined()
  })
  it('does not replay a pending receipt on a private route when SDK loading finishes late',async()=>{
    const s=await import('../MetaPixelService');s.trackMetaPixelPage('/oauth2/redirect');s.updateMetaPixelConsent(accept)
    const pending=s.trackMetaOAuthRegistration('12345678-1234-4234-8234-123456789012')
    s.pauseMetaPixel();s.trackMetaPixelPage('/transactions');script().dispatchEvent(new Event('load'))
    expect(await pending).toBe(false);expect(pixel().queue.filter((c:unknown[])=>c[2]==='CompleteRegistration')).toHaveLength(0)
  })
})
