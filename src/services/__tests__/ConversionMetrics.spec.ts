import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import { nextTick } from 'vue'
import LoginView from '@/views/LoginView.vue'
import SegmentLandingPage from '@/views/SegmentLandingPage.vue'
import content from '@/assets/locales/modules/contentExperience'
import conversion from '@/assets/locales/modules/landingConversion'
import pt from '@/assets/locales/pt.json'
import { observeLandingRender, observeSignupView, reportConversion, setMeasurementConsent } from '../LandingMetrics'
import { updateMetaPixelConsent } from '../MetaPixelService'

vi.mock('@/plugins/userStore', () => ({ useUserStore: () => ({ isAuthenticated: false }) }))
vi.mock('@/services/AuthService', () => ({ default: {} }))
vi.mock('@/services/OnboardingOrchestrator', () => ({ default: {} }))
vi.mock('@/i18n', () => ({ updateI18nLocale: vi.fn() }))

const send = vi.fn<typeof fetch>()
const events = () => send.mock.calls.map(([, options]) => JSON.parse(String(options?.body)))
const page = (path: string) => observeLandingRender(path, () => {})
const consent = (allow: boolean) => updateMetaPixelConsent({ purposes: { '4': allow, '5': false } })

beforeEach(() => {
  vi.stubEnv('VITE_CONVERSION_METRICS_ENABLED', 'true')
  vi.stubEnv('VITE_API_BASE_URL', 'https://api.cobudget.app/api')
  vi.stubGlobal('location', new URL('https://cobudget.app/login?email=private&token=secret'))
  vi.stubGlobal('fetch', send.mockReset().mockResolvedValue(new Response()))
  page('/dashboard')
  consent(true)
})

afterEach(() => {
  page('/dashboard')
  setMeasurementConsent(false)
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('anonymous conversion events', () => {
  it('requires the separate opt-in build flag and affirmative measurement consent', () => {
    page('/login')
    vi.stubEnv('VITE_CONVERSION_METRICS_ENABLED', undefined)
    reportConversion('signup_view')
    vi.stubEnv('VITE_CONVERSION_METRICS_ENABLED', 'true')
    updateMetaPixelConsent()
    reportConversion('signup_email')
    consent(false)
    reportConversion('signup_email')
    consent(true)
    expect(send).not.toHaveBeenCalled()
    reportConversion('signup_view')
    consent(false)
    reportConversion('signup_google')
    expect(events()).toEqual([{ route: '/login', event: 'signup_view' }])
    expect(send).toHaveBeenCalledWith('https://api.cobudget.app/api/marketing/landing-signal',
      expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true }))
  })

  it('rejects arbitrary events, invalid route pairs, query strings and private pages', () => {
    for (const route of ['/dashboard', '/checkout', '/login?token=secret', '/para-casa', '__proto__']) {
      page(route)
      reportConversion('signup_view')
    }
    page('/login')
    reportConversion('secret' as never)
    reportConversion('plan_team')
    expect(send).not.toHaveBeenCalled()
  })

  it('sends once per path visit even with query cleanup or a network failure', () => {
    send.mockRejectedValueOnce(new Error('offline'))
    page('/choose-plan')
    reportConversion('plan_casa')
    page('/choose-plan')
    reportConversion('plan_casa')
    page('/login')
    reportConversion('signup_google')
    page('/choose-plan')
    reportConversion('plan_casa')
    expect(events().map(e => e.event)).toEqual(['plan_casa', 'signup_google', 'plan_casa'])
  })

  it('never sends from previews or with the master switch disabled', () => {
    page('/login')
    vi.stubGlobal('location', new URL('http://localhost:5173'))
    reportConversion('signup_view')
    vi.stubGlobal('location', new URL('https://cobudget.app'))
    vi.stubEnv('VITE_LANDING_METRICS_ENABLED', 'false')
    reportConversion('signup_email')
    expect(send).not.toHaveBeenCalled()
  })

  it('discards hidden signup views after exit or revocation', () => {
    page('/login')
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    let leave!: () => void
    observeSignupView(stop => { leave = stop })
    leave()
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(send).not.toHaveBeenCalled()
    visibility.mockReturnValue('hidden')
    observeSignupView(stop => { leave = stop })
    consent(false)
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(send).not.toHaveBeenCalled()
    leave()
  })

  it('counts an actual simulation change and separates the CTA from the rendered signup', async () => {
    const router = createRouter({ history: createMemoryHistory(), routes: [
      { path: '/para-casa', component: SegmentLandingPage, props: { segment: 'casa' } },
      { path: '/login', name: 'login', component: LoginView },
      ...['landing', 'choose-plan', 'blog', 'privacy-policy', 'cookie-policy', 'terms-of-use']
        .map(name => ({ name, path: '/' + name, component: { template: '<div/>' } })),
    ] })
    router.afterEach(to => page(to.path))
    await router.push('/para-casa')
    const app = mount({ template: '<RouterView />' }, { global: {
      plugins: [router, createI18n({ legacy: false, locale: 'pt', messages: { pt: { ...pt, ...content.pt, conversion: conversion.pt } } })],
      stubs: { 'v-icon': true },
    } })
    try {
      const choices = app.findAll('#simulation button')
      await choices[0].trigger('click')
      expect(send).not.toHaveBeenCalled()
      await choices[1].trigger('click')
      await choices[0].trigger('click')
      await app.get('.segment-hero .conversion-button--primary').trigger('click')
      await vi.waitFor(() => expect(app.find('#signup-email').exists()).toBe(true))
      expect(app.get('h1').text()).toBe(conversion.pt.signupTitle)
      expect(events()).toEqual([
        { route: '/para-casa', event: 'demo_changed' },
        { route: '/para-casa', event: 'cta_hero' },
        { route: '/login', event: 'signup_view' },
      ])
      await router.replace('/login')
      expect(app.find('#signup-email').exists()).toBe(false)
      await router.replace('/login?signup=true')
      expect(events()).toHaveLength(3)
      await router.push('/para-casa')
      consent(false)
      send.mockClear()
      await router.push('/login?signup=true')
      expect(send).not.toHaveBeenCalled()
      consent(true)
      await nextTick()
      expect(events()).toEqual([{ route: '/login', event: 'signup_view' }])
    } finally {
      app.unmount()
    }
  })
})
