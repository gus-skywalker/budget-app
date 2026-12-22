import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import CheckoutView from '@/views/CheckoutView.vue'
import pt from '@/assets/locales/pt.json'
import conversion from '@/assets/locales/modules/landingConversion'
import { readBillingCheckoutContext } from '@/services/BillingWorkspaceContext'

const mocks = vi.hoisted(() => ({
  route: { query: { plan: 'ANNUAL', uiLocale: 'pt', countryCode: 'BR' } },
  decide: vi.fn(),
  claim: vi.fn(),
  startSubscription: vi.fn(),
  getOperationStatus: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mocks.route,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/plugins/userStore', () => ({
  useUserStore: () => ({ user: { id: 'test-actor' }, language: 'pt', getWorkspaces: [] }),
}))
vi.mock('@/services/BillingDecisionService', () => ({ default: { decide: mocks.decide } }))
vi.mock('@/services/BillingPromotionService', () => ({ default: { claim: mocks.claim } }))
vi.mock('@/services/BillingOrchestrationService', () => ({
  default: { startSubscription: mocks.startSubscription, getOperationStatus: mocks.getOperationStatus },
}))

describe('Checkout launch promotion', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    localStorage.clear()
    mocks.decide.mockResolvedValue({ data: { action: 'START_SUBSCRIPTION', billingAccountId: 'test-billing', trialDays: 30 } })
    mocks.claim.mockResolvedValue({ data: { claimId: 'test-claim', discountPercent: 27 } })
    mocks.startSubscription.mockResolvedValue({ data: {} })
    mocks.getOperationStatus.mockResolvedValue({ data: { status: 'DISPATCHED' } })
  })

  it.each([
    ['MONTHLY', '40,15', '55,00'],
    ['ANNUAL', '401,50', '550,00'],
    ['BUSINESS_MONTHLY', '108,77', '149,00'],
    ['BUSINESS_ANNUAL', '1.087,70', '1.490,00'],
  ])('reserves and forwards the first paid cycle discount for %s', async (plan, discounted, regular) => {
    mocks.route.query.plan = plan
    // Exercise checkout setup and dispatch without rendering the unrelated page layout.
    const wrapper = mount({ ...CheckoutView, render: () => null }, {
      global: { plugins: [createI18n({ legacy: false, locale: 'pt', messages: { pt } })] },
    })
    await flushPromises()

    expect(mocks.claim).toHaveBeenCalledWith(expect.objectContaining({ plan, actor: 'test-actor', billingAccountId: 'test-billing' }))
    expect(mocks.startSubscription).not.toHaveBeenCalled()
    const checkout = wrapper.vm as any
    expect(checkout.promotionDialogOpen).toBe(true)
    expect(checkout.hasFreeTrial).toBe(true)
    expect(checkout.formattedPromoPrice).toContain(discounted)
    expect(checkout.formattedPlanPrice).toContain(regular)
    expect(readBillingCheckoutContext()).toMatchObject({ plan, promotionClaimId: 'test-claim', promotionDiscountPercent: 27 })

    await checkout.continueCheckout()
    expect(mocks.startSubscription).toHaveBeenCalledWith(expect.objectContaining({
      plan,
      promotionClaimId: 'test-claim',
      promotionCampaignKey: 'launch-30-15',
      promotionDiscountPercent: 27,
    }))
    expect(checkout.error).toBeNull()
    wrapper.unmount()
  })

  it('requires an explicit continuation at the regular price if the promotion cannot be confirmed', async () => {
    mocks.claim.mockRejectedValueOnce(new Error('Promotion campaign is not active'))
    const wrapper = mount({ ...CheckoutView, render: () => null }, {
      global: { plugins: [createI18n({ legacy: false, locale: 'pt', messages: { pt: { ...pt, conversion: conversion.pt } } })] },
    })
    await flushPromises()

    const checkout = wrapper.vm as any
    expect(checkout.canContinueAtRegularPrice).toBe(true)
    expect(checkout.promotionDialogOpen).toBe(false)
    expect(mocks.startSubscription).not.toHaveBeenCalled()
    expect(readBillingCheckoutContext()?.promotionClaimId).toBeFalsy()

    await checkout.continueCheckout()
    expect(mocks.startSubscription).toHaveBeenCalledWith(expect.objectContaining({
      plan: mocks.route.query.plan,
      promotionClaimId: null,
      promotionDiscountPercent: null,
    }))
    wrapper.unmount()
  })
})
