<template>
  <div class="plan-offer">
    <h2>{{ t(`launchOffer.${tier}.name`) }}</h2>
    <p class="plan-offer__price">
      <strong>{{ formatPublicPlanPrice(plan.amount, locale) }}</strong>
      <span>/ {{ t(cycle === 'month' ? 'launchOffer.perMonth' : 'launchOffer.perYear') }}</span>
    </p>
    <ul>
      <li v-for="index in 3" :key="index">{{ t(`launchOffer.${tier}.benefit${index}`) }}</li>
    </ul>
    <button class="conversion-button conversion-button--primary" type="button" @click="emit('select', plan.id)">
      {{ t(tier === 'casa' ? 'conversion.casa.cta' : 'conversion.negocio.cta') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { PLAN_DETAILS, type BillingPeriod, type PlanId } from '@/constants/plans'
import { formatPublicPlanPrice } from '@/utils/pricing'

const props = defineProps<{ tier: 'casa' | 'team'; cycle: BillingPeriod }>()
const emit = defineEmits<{ select: [plan: PlanId] }>()
const { t, locale } = useI18n()

const plans = {
  casa: { month: 'MONTHLY', year: 'ANNUAL' },
  team: { month: 'BUSINESS_MONTHLY', year: 'BUSINESS_ANNUAL' },
} as const
const plan = computed(() => PLAN_DETAILS[plans[props.tier][props.cycle]])
</script>

<style scoped>
.plan-offer { display: flex; flex-direction: column; flex: 1; gap: 14px; min-width: 0; }
.plan-offer h2 { font-size: 1.9rem; }
.plan-offer__price { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; margin: 0; }
.plan-offer__price strong { font-size: clamp(1.6rem, 2.8vw, 2.25rem); line-height: 1.2; }
.plan-offer__price span { color: var(--conversion-muted); }
.plan-offer ul { display: grid; gap: 8px; padding-left: 18px; margin: 0 0 6px; }
.plan-offer button { margin-top: auto; }
</style>
