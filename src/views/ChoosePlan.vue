<template>
  <div id="choose-plan-page" class="conversion-page">
    <header class="conversion-header">
      <div class="conversion-shell conversion-header-row">
        <RouterLink class="conversion-brand" :to="{ name: 'landing', query: source }">
          <img src="/logo.jpg" width="34" height="34" alt="" />
          CoBudget
        </RouterLink>
        <nav class="conversion-nav" :aria-label="t('conversion.menu')">
          <RouterLink :to="{ name: 'login' }">{{ t('authentication.login.title') }}</RouterLink>
        </nav>
      </div>
    </header>

    <main id="plans" class="conversion-shell plan-comparison">
      <h1>{{ t('conversion.plansTitle') }}</h1>
      <p class="conversion-lead">{{ t('conversion.plansIntro') }}</p>
      <div class="plan-cycle" role="group" :aria-label="t('conversion.prices')">
        <button v-for="option in cycles" :key="option.value"
          class="conversion-button" type="button"
          :aria-pressed="cycle === option.value" @click="setCycle(option.value)">
          {{ t(option.label) }}
        </button>
      </div>

      <div class="plans-grid">
        <article v-for="tier in tiers" :key="tier" class="plan-card" :class="{ 'plan-card--focus': tier === activeTier }">
          <PlanOfferCard v-if="tier !== 'free'" :tier="tier" :cycle="cycle" @select="plan => selectPlan(plan)" />
          <template v-else>
            <h2>{{ t('choosePlan.free_name') }}</h2>
            <p class="free-price">{{ formatPublicPlanPrice(0, locale) }}</p>
            <p>{{ t('conversion.freeIntro') }}</p>
            <ul>
              <li v-for="index in [2, 4, 5]" :key="index">{{ t(`choosePlan.free_feature_${index}`) }}</li>
            </ul>
            <RouterLink class="conversion-button free-button" :to="freeLocation"
              @click="!userStore.isAuthenticated && reportConversion('plan_free')">{{ t('conversion.startFree') }}</RouterLink>
          </template>
        </article>
      </div>

      <p class="plan-review">{{ t('conversion.reviewOffer') }}</p>

      <section v-if="route.query.feature === 'connected-finance'" class="plan-note">
        <h2>{{ t('choosePlan.connected_finance_title') }}</h2>
        <p>{{ t('choosePlan.connected_finance_description') }}</p>
      </section>
      <section class="plan-note">
        <h2>{{ t('choosePlan.ai_title') }}</h2>
        <ul>
          <li v-for="index in 4" :key="index">{{ t(`choosePlan.ai_feature_${index}`) }}</li>
        </ul>
      </section>
      <section class="plan-note">
        <h2>{{ t('choosePlan.cancellation_title') }}</h2>
        <p>{{ t('choosePlan.cancellation_text') }}</p>
      </section>
      <div class="plan-faq"><FAQ :faqs="faqs" /></div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { reportConversion } from '@/services/LandingMetrics'
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import FAQ from '@/components/FAQ.vue'
import PlanOfferCard from '@/components/PlanOfferCard.vue'
import type { BillingPeriod, PlanId } from '@/constants/plans'
import { useUserStore } from '@/plugins/userStore'
import { acquisitionQuery, findPaidPlan, planCheckoutLocation, planSignupLocation } from '@/utils/planSignup'
import { formatPublicPlanPrice } from '@/utils/pricing'

const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const userStore = useUserStore()
const source = computed(() => acquisitionQuery(route.query))
const cycles = [
  { value: 'month', label: 'choosePlan.monthly_label' },
  { value: 'year', label: 'choosePlan.annual_label' },
] as const
const cycle = computed<BillingPeriod>(() => route.query.cycle === 'annual' ? 'year' : 'month')
const activeTier = computed<'casa' | 'team' | null>(() => {
  if (route.query.segment === 'casa') return 'casa'
  if (route.query.segment === 'negocio') return 'team'
  return null
})
const defaultTiers = ['free', 'casa', 'team'] as const
const tiers = computed(() => {
  const first = activeTier.value
  return first ? [first, ...defaultTiers.filter(tier => tier !== first)] : defaultTiers
})
const freeLocation = computed(() => userStore.isAuthenticated
  ? { name: 'dashboard' }
  : { name: 'login', query: { ...source.value, signup: 'true' } })

const faqs = [1, 2, 3, 4, 5].map(index => ({
  question: `choosePlanFaq.q${index}`,
  answer: `choosePlanFaq.a${index}`,
}))

function setCycle(period: BillingPeriod) {
  void router.replace({ query: { ...route.query, cycle: period === 'year' ? 'annual' : undefined } })
}

function selectPlan(plan: PlanId, replace = false) {
  if (!replace && !userStore.isAuthenticated) {
    reportConversion(plan.startsWith('BUSINESS_') ? 'plan_team' : 'plan_casa')
  }
  const target = userStore.isAuthenticated
    ? planCheckoutLocation(plan)
    : planSignupLocation(plan, route.query)
  return replace ? router.replace(target) : router.push(target)
}

watch(() => route.query.plan, value => {
  const preselected = findPaidPlan(value)
  if (route.name === 'choose-plan' && preselected) void selectPlan(preselected.id, true)
}, { immediate: true })
</script>

<style src="@/assets/styles/landingConversion.css"></style>

<style scoped>
.plan-comparison { padding-block: clamp(30px, 5vw, 58px) 58px; }
.plan-comparison h1 { font-size: clamp(2.25rem, 5vw, 4.2rem); }
.plan-cycle { display: flex; gap: 8px; margin: 20px 0; }
.plan-cycle button[aria-pressed='true'] { background: var(--conversion-ink); color: #fff; border-color: var(--conversion-ink); }
.plans-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.plan-card { display: flex; flex-direction: column; gap: 14px; padding: clamp(18px, 3vw, 27px); border: 1px solid var(--conversion-line); border-radius: 18px; background: var(--conversion-white); }
.plan-card--focus { border-color: var(--conversion-orange); box-shadow: inset 0 3px var(--conversion-orange); }
.plan-card h2 { font-size: 1.9rem; }
.plan-card :is(p, ul) { margin: 0; }
.plan-card ul { display: grid; gap: 8px; padding-left: 18px; }
.free-price { font-size: clamp(1.6rem, 2.8vw, 2.25rem); line-height: 1.2; font-weight: 750; }
.free-button { margin-top: auto; }
.plan-review { margin: 14px 0 26px; color: var(--conversion-muted); }
.plan-note { padding-block: 20px; border-top: 1px solid var(--conversion-line); }
.plan-note h2 { margin-bottom: 10px; font-size: 1.65rem; }
.plan-note ul { padding-left: 20px; }
.plan-faq { margin-top: 18px; }
@media (max-width: 840px) {
  .plans-grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
