import type { LocationQueryRaw } from 'vue-router'
import { PLAN_LIST, type PlanId } from '@/constants/plans'

export function findPaidPlan(value: unknown) {
  return PLAN_LIST.find(({ id }) => id === value)
}

export function acquisitionQuery(query: LocationQueryRaw) {
  return Object.fromEntries(Object.entries(query).filter(([key, value]) =>
    typeof value === 'string' && /^(utm_[a-z_]+|fbclid|gclid)$/.test(key)
  ))
}

export function planSignupLocation(plan: PlanId, source: LocationQueryRaw = {}) {
  return { name: 'login', query: { ...acquisitionQuery(source), signup: 'true', plan, redirect: '/checkout' } }
}

export function planCheckoutLocation(plan: PlanId) {
  return { name: 'checkout', query: { plan } }
}

const continuationKey = 'cobudget.plan-signup'
const maxAgeMs = 24 * 60 * 60 * 1000
type Channel = 'email' | 'google'

function continuationStorage(channel: Channel) {
  // Verification can open a new tab. Google returns to the tab that initiated authorization.
  return channel === 'email' ? window.localStorage : window.sessionStorage
}

export function rememberPlanSignup(channel: Channel, plan: PlanId | undefined, signup = false) {
  try {
    const storage = continuationStorage(channel)
    if (plan) storage.setItem(continuationKey, JSON.stringify({ plan, signup, time: Date.now() }))
    else storage.removeItem(continuationKey)
  } catch { /* The current route still carries the selection. */ }
}

export function readPlanSignup(channel: Channel) {
  try {
    const storage = continuationStorage(channel)
    const raw = storage.getItem(continuationKey)
    if (!raw) return null

    const entry = JSON.parse(raw)
    const plan = findPaidPlan(entry.plan)
    if (!plan || !Number.isFinite(entry.time) || Date.now() - entry.time > maxAgeMs) {
      storage.removeItem(continuationKey)
      return null
    }
    return { plan: plan.id, signup: entry.signup === true }
  } catch {
    return null
  }
}
