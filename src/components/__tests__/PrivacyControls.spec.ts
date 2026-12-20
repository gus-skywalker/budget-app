import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PrivacyControls from '../compliance/PrivacyControls.vue'
const updateConsent = vi.hoisted(() => vi.fn())
vi.mock('@/services/MetaPixelService', () => ({ updateMetaPixelConsent: updateConsent }))
beforeEach(() => {
  document.head.innerHTML = ''
  delete (window as any)._iub
  updateConsent.mockClear()
})
describe('Iubenda marketing consent bridge', () => {
  it('handles restored preferences, changes and errors through the Pixel consent gate', () => {
    const wrapper = mount(PrivacyControls)
    const config = (window as any)._iub.csConfiguration
    expect(config.perPurposeConsent).toBe(true)
    expect(config.purposes.split(',')).toContain('5')
    const preference = { purposes: { '5': true } }
    config.callback.onPreferenceExpressedOrNotNeeded(preference)
    config.callback.onPreferenceFirstExpressed({ purposes: { '5': false } })
    config.callback.onConsentRejected()
    config.callback.onStartupFailed()
    expect(updateConsent.mock.calls).toEqual([[preference], [{ purposes: { '5': false } }], [{ purposes: { '5': false } }], []])
    wrapper.unmount()
  })
  it('does not duplicate the consent scripts on remount', () => {
    mount(PrivacyControls).unmount()
    mount(PrivacyControls).unmount()
    expect(document.querySelectorAll('#iubenda-cookie-solution-script')).toHaveLength(1)
    expect(document.querySelectorAll('#iubenda-autoblocking-script')).toHaveLength(1)
    expect(document.querySelector('[src*="fbevents.js"]')).toBeNull()
  })
})
