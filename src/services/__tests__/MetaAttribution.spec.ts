import { beforeEach, describe, expect, it, vi } from 'vitest'
beforeEach(() => {
  vi.resetModules(); localStorage.clear(); document.cookie='_fbc=;max-age=0'; document.cookie='_fbp=;max-age=0'
  vi.stubGlobal('location',new URL('https://cobudget.app/?fbclid=RealClick_ID&utm_source=instagram&utm_campaign=casa_01'))
})
describe('consented campaign continuity', () => {
  it('captures a real URL click only when explicitly called, and survives the login/verification journey', async () => {
    const a = await import('../MetaAttribution')
    expect(localStorage.length).toBe(0)
    expect(a.readMetaAttribution().fbc).toBeUndefined()
    a.captureMetaAttribution()
    const first=a.readMetaAttribution()
    expect(first.fbc).toMatch(/^fb\.1\.\d+\.RealClick_ID$/)
    expect(first.utmSource).toBe('instagram')
    vi.stubGlobal('location',new URL('https://cobudget.app/login'))
    vi.resetModules()
    const reloaded=await import('../MetaAttribution')
    expect(reloaded.readMetaAttribution()).toEqual(first)
    reloaded.clearMetaAttribution()
    expect(reloaded.readMetaAttribution().fbc).toBeUndefined()
  })
  it('never invents a click on organic traffic and rejects unbounded or personal query values', async () => {
    vi.stubGlobal('location',new URL('https://cobudget.app/?utm_source=person@example.com&fbclid=%3Cbad%3E'))
    const a=await import('../MetaAttribution');a.captureMetaAttribution()
    expect(a.readMetaAttribution().fbc).toBeUndefined()
    expect(a.readMetaAttribution().utmSource).toBeUndefined()
  })
  it('expires stored attribution and keeps the timestamp stable for a repeated click', async () => {
    const a=await import('../MetaAttribution');a.captureMetaAttribution()
    const first=a.readMetaAttribution().fbc
    a.captureMetaAttribution();expect(a.readMetaAttribution().fbc).toBe(first)
    localStorage.setItem('cobudget.meta.attribution',JSON.stringify({capturedAt:Date.now()-91*86400000,fbc:first}))
    expect(a.readMetaAttribution().fbc).toBeUndefined()
  })
})
