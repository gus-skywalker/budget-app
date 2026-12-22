<template>
  <div class="conversion-page segment-page" :class="`segment-page--${segment}`">
    <header class="conversion-header">
      <div class="conversion-shell conversion-header-row">
        <RouterLink class="conversion-brand" :to="{ name: 'landing', query: source }">
          <img src="/logo.jpg" width="34" height="34" alt="" />
          CoBudget
        </RouterLink>
        <nav class="conversion-nav" :aria-label="t('conversion.menu')">
          <RouterLink :to="compareLocation" @click="reportConversion('compare_plans')">{{ t('conversion.viewPlans') }}</RouterLink>
          <RouterLink :to="{ name: 'login' }">{{ t('authentication.login.title') }}</RouterLink>
        </nav>
      </div>
    </header>

    <main>
      <section class="segment-hero conversion-section">
        <div class="conversion-shell segment-grid">
          <div>
            <span class="conversion-eyebrow">{{ t(`launchOffer.${tier}.name`) }}</span>
            <h1>{{ t(`conversion.${segment}.title`) }}</h1>
            <p class="conversion-lead">{{ t(`conversion.${segment}.intro`) }}</p>
            <div class="conversion-action-row">
              <RouterLink class="conversion-button conversion-button--primary" :to="startLocation"
                @click="!userStore.isAuthenticated && reportConversion('cta_hero')">
                {{ t(`conversion.${segment}.cta`) }}
                <v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
              </RouterLink>
              <a class="conversion-button" href="#simulation">{{ t('conversion.openDemo') }}</a>
            </div>
            <p class="segment-price">
              {{ t('conversion.regularPrice') }} · {{ formatPublicPlanPrice(plan.amount, locale) }} / {{ t('launchOffer.perMonth') }}
            </p>
          </div>
          <div id="simulation">
            <ScenarioDemo :key="segment" :kind="segment" />
          </div>
        </div>
      </section>

      <section id="how-it-works" class="conversion-section">
        <div class="conversion-shell segment-method">
          <div>
            <h2>{{ t(`conversion.${segment}.howTitle`) }}</h2>
            <p class="conversion-lead">{{ t('conversion.fromApp') }}</p>
            <ul class="segment-benefits">
              <li v-for="index in [1, 2, 3]" :key="index">{{ t(`launchOffer.${tier}.benefit${index}`) }}</li>
            </ul>
            <div class="conversion-action-row">
              <RouterLink class="conversion-button conversion-button--primary" :to="startLocation"
                @click="!userStore.isAuthenticated && reportConversion('cta_details')">
                {{ t(`conversion.${segment}.cta`) }}
              </RouterLink>
              <RouterLink class="conversion-button" :to="compareLocation" @click="reportConversion('compare_plans')">{{ t('conversion.compare') }}</RouterLink>
            </div>
            <p class="segment-price">{{ t('conversion.reviewOffer') }}</p>
          </div>
          <ScenarioDemo v-if="segment === 'casa'" kind="shared" />
          <TrustContextCard v-else compact context="banking" />
        </div>
      </section>

      <section class="segment-faq conversion-section">
        <div class="conversion-shell">
          <h2>{{ t('faq.title') }}</h2>
          <details>
            <summary>{{ t('conversion.bankTitle') }}</summary>
            <p>{{ t('conversion.bankAnswer') }}</p>
          </details>
          <details>
            <summary>{{ t('faq.q5') }}</summary>
            <p>{{ t('faq.a5') }}</p>
          </details>
        </div>
      </section>
    </main>

    <footer class="conversion-footer">
      <div class="conversion-shell">
        <RouterLink :to="{ name: 'blog' }">{{ t('contentExperience.common.blog') }}</RouterLink>
        <RouterLink to="/privacy-policy">{{ t('footer.privacy_policy') }}</RouterLink>
        <RouterLink to="/cookie-policy">{{ t('footer.cookie_policy') }}</RouterLink>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { reportConversion } from '@/services/LandingMetrics'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import ScenarioDemo from '@/components/landing/ScenarioDemo.vue'
import TrustContextCard from '@/components/TrustContextCard.vue'
import { PLAN_DETAILS } from '@/constants/plans'
import { useUserStore } from '@/plugins/userStore'
import { acquisitionQuery, planCheckoutLocation, planSignupLocation } from '@/utils/planSignup'
import { formatPublicPlanPrice } from '@/utils/pricing'

const props = defineProps<{ segment: 'casa' | 'negocio' }>()
const { t, locale } = useI18n()
const route = useRoute()
const userStore = useUserStore()
const tier = computed(() => props.segment === 'casa' ? 'casa' : 'team')
const plan = computed(() => PLAN_DETAILS[tier.value === 'casa' ? 'MONTHLY' : 'BUSINESS_MONTHLY'])
const source = computed(() => acquisitionQuery(route.query))
const compareLocation = computed(() => ({ name: 'choose-plan', query: { ...source.value, segment: props.segment } }))
const startLocation = computed(() => userStore.isAuthenticated
  ? planCheckoutLocation(plan.value.id)
  : planSignupLocation(plan.value.id, route.query))
</script>

<style src="@/assets/styles/landingConversion.css"></style>

<style scoped>
.segment-page--negocio { --conversion-orange: #12625c; }
.segment-hero { background: radial-gradient(ellipse at 90% 3%, #f1ddc5, transparent 62%); }
.segment-page--negocio .segment-hero { background: radial-gradient(ellipse at 90% 3%, #cfe6dc, transparent 62%); }
.segment-grid, .segment-method { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(20px, 5vw, 68px); align-items: center; }
.segment-price { color: var(--conversion-muted); margin: 10px 0 0; font-size: .92rem; }
.segment-benefits { margin: 18px 0; padding-left: 20px; display: grid; gap: 8px; }
.segment-faq { background: #efeade; }
.segment-faq h2 { margin-bottom: 20px; }
.segment-faq details { border-top: 1px solid #a9a99e; padding: 14px 0; max-width: 720px; }
.segment-faq summary { font-weight: 700; cursor: pointer; }
.segment-faq p { margin: 8px 0 0; color: var(--conversion-muted); }
#simulation { scroll-margin: 14px; }
@media (max-width: 780px) {
  .segment-grid, .segment-method { grid-template-columns: minmax(0, 1fr); }
  .segment-hero { padding-block: 28px 40px; }
}
</style>
