import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findPaidPlan, planSignupLocation, readPlanSignup, rememberPlanSignup } from '@/utils/planSignup'

describe('paid plan signup', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })

  it('sends the explicit plan to signup and keeps redirects internal', () => {
    expect(planSignupLocation('ANNUAL', {
      utm_source: 'newsletter',
      redirect: 'https://example.com/checkout',
      plan: 'BUSINESS_MONTHLY',
    })).toEqual({
      name: 'login',
      query: { signup: 'true', redirect: '/checkout', plan: 'ANNUAL', utm_source: 'newsletter' },
    })
    expect(findPaidPlan('__proto__')).toBeUndefined()
  })

  it('keeps email and Google continuations independent and discards expired plans', () => {
    const now = vi.spyOn(Date, 'now')
    try {
      now.mockReturnValue(0)
      rememberPlanSignup('email', 'ANNUAL')
      rememberPlanSignup('google', 'BUSINESS_MONTHLY', true)

      expect(readPlanSignup('email')).toEqual({ plan: 'ANNUAL', signup: false })
      expect(readPlanSignup('google')).toEqual({ plan: 'BUSINESS_MONTHLY', signup: true })

      rememberPlanSignup('google', undefined)
      expect(readPlanSignup('google')).toBeNull()

      now.mockReturnValue(25 * 60 * 60 * 1000)
      expect(readPlanSignup('email')).toBeNull()
    } finally {
      now.mockRestore()
    }
  })
})
