import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import PlanOfferCard from '@/components/PlanOfferCard.vue'
import pt from '@/assets/locales/pt.json'
import landingConversion from '@/assets/locales/modules/landingConversion'

describe('PlanOfferCard', () => {
  it.each([
    { tier: 'casa' as const, monthly: '55,00', annual: '550,00', monthlyId: 'MONTHLY', annualId: 'ANNUAL' },
    { tier: 'team' as const, monthly: '149,00', annual: '1.490,00', monthlyId: 'BUSINESS_MONTHLY', annualId: 'BUSINESS_ANNUAL' },
  ])('shows the regular $tier price and emits the plan for the selected billing cycle', async ({ tier, monthly, annual, monthlyId, annualId }) => {
    const wrapper = mount(PlanOfferCard, {
      props: { tier, cycle: 'month' },
      global: {
        plugins: [createI18n({ legacy: false, locale: 'pt', messages: { pt: { ...pt, conversion: landingConversion.pt } } })],
      },
    })

    expect(wrapper.get('.plan-offer__price').text()).toContain(monthly)
    expect(wrapper.get('.plan-offer__price').text()).toContain('/ mês')
    await wrapper.get('button').trigger('click')

    await wrapper.setProps({ cycle: 'year' })
    expect(wrapper.get('.plan-offer__price').text()).toContain(annual)
    expect(wrapper.get('.plan-offer__price').text()).toContain('/ ano')
    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('select')).toEqual([[monthlyId], [annualId]])
  })
})
