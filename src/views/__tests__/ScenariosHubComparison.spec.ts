import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import ScenariosHubView from '@/views/ScenariosHubView.vue'

const simulations = vi.hoisted(() => ({
  list: vi.fn().mockResolvedValue({
    data: [
      { id: 'one', name: 'Compra à vista', deltas: [], scenarioMonthlyImpact: -400 },
      { id: 'two', name: 'Compra parcelada', deltas: [], scenarioMonthlyImpact: -200 },
    ],
  }),
  saveComparison: vi.fn().mockResolvedValue({ data: { id: 'saved', name: 'Compra à vista vs Compra parcelada' } }),
}))
vi.mock('@/services/ScenarioService', () => ({ default: simulations }))
vi.mock('@/services/DecisionService', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('@/plugins/userStore', () => ({ useUserStore: () => ({ canWrite: true }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key, locale: { value: 'pt' } }) }))

describe('real scenario comparison', () => {
  it('saves exactly two selected workspace scenarios through the existing API', async () => {
    const wrapper = mount(ScenariosHubView, {
      global: { stubs: {
        PageHeader: true, AlertStrip: true, VIcon: true, VTooltip: true,
        VBtn: { template: '<button><slot /></button>' },
        VSelect: {
          props: ['items', 'modelValue'],
          emits: ['update:modelValue'],
          template: '<select :value="modelValue" @change="$emit(\'update:modelValue\', $event.target.value)"><option v-for="item in items" :value="item.id">{{ item.name }}</option></select>',
        },
      } },
    })
    await flushPromises()
    await wrapper.get('[aria-controls="scenario-comparison"]').trigger('click')
    const selects = wrapper.findAll('#scenario-comparison select')
    await selects[0].setValue('one')
    expect(wrapper.get('#scenario-comparison button').attributes()).toHaveProperty('disabled')
    await selects[1].setValue('two')
    expect(wrapper.get('#scenario-comparison').text()).toContain('Compra parcelada')
    await wrapper.get('#scenario-comparison button').trigger('click')
    await flushPromises()
    expect(simulations.saveComparison).toHaveBeenCalledExactlyOnceWith(['one', 'two'])
    expect(wrapper.get('#scenario-comparison [role="status"]').text()).toContain('compare_save_success')
    wrapper.unmount()
  })
})
