import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ScenarioDemo from '@/components/landing/ScenarioDemo.vue'
import conversion from '@/assets/locales/modules/landingConversion'

function mountDemo(kind: 'casa' | 'shared' | 'negocio') {
  return mount(ScenarioDemo, {
    props: { kind },
    global: {
      plugins: [createI18n({ legacy: false, locale: 'pt', messages: { pt: { conversion: conversion.pt } } })],
    },
  })
}

describe('ScenarioDemo', () => {
  it('updates the household monthly balances and announces the tightest month', async () => {
    const demo = mountDemo('casa')

    expect(demo.get('.tight-month').text()).toBe('-140')
    expect(demo.get('[aria-live]').text()).toContain('fevereiro, faltariam')
    await demo.findAll('button')[1].trigger('click')

    expect(demo.get('.tight-month').text()).toBe('60')
    expect(demo.get('[aria-live]').text()).toContain('fevereiro, o mês mais apertado')
    expect(demo.findAll('button')[1].attributes('aria-pressed')).toBe('true')
  })

  it('accumulates hiring costs from the selected start month', async () => {
    const demo = mountDemo('negocio')

    expect(demo.get('.tight-month').text()).toBe('-2.500')
    expect(demo.get('[aria-live]').text()).toContain('março, faltariam')
    await demo.findAll('button')[1].trigger('click')

    expect(demo.get('.tight-month').text()).toBe('11.000')
    expect(demo.get('[aria-live]').text()).toContain('março, o mês mais apertado')
  })

  it('compares the visitor decision with the other participant', async () => {
    const demo = mountDemo('shared')

    expect(demo.get('[aria-live]').text()).toContain('prazos diferentes')
    await demo.findAll('button')[1].trigger('click')
    expect(demo.get('[aria-live]').text()).toContain('mesma opção')
  })
})
