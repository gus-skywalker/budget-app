<template>
  <section class="scenario-demo" :aria-label="t(`conversion.${kind}.demoTitle`)">
    <div class="demo-heading">
      <span>{{ t('conversion.example') }}</span>
      <h3>{{ t(`conversion.${kind}.demoTitle`) }}</h3>
      <p>{{ t(`conversion.${kind}.assumption`) }}</p>
    </div>

    <div v-if="kind === 'shared'" class="shared-demo">
      <div class="shared-person">
        <span class="shared-avatar" aria-hidden="true">M</span>
        <div>
          <strong>Marina</strong>
          <p>{{ t('conversion.shared.marina', { amount: money(200) }) }}</p>
        </div>
      </div>

      <div class="demo-options" role="group" :aria-label="t('conversion.shared.choose')">
        <button v-for="(label, index) in options" :key="label" type="button"
          :aria-pressed="selected === index" @click="selectOption(index)">
          {{ label }}
        </button>
      </div>

      <div class="demo-result" aria-live="polite" aria-atomic="true">
        <strong>{{ t(`conversion.shared.${selected === 1 ? 'agreement' : 'discussion'}`) }}</strong>
        <p>{{ t(`conversion.shared.${selected === 1 ? 'agreementDetail' : 'discussionDetail'}`) }}</p>
      </div>
    </div>

    <template v-else>
      <div class="demo-options" role="group" :aria-label="t('conversion.compareOptions')">
        <button v-for="(label, index) in options" :key="label" type="button"
          :aria-pressed="selected === index" @click="selectOption(index)">
          {{ label }}
        </button>
      </div>

      <table class="demo-table">
        <caption>{{ t(`conversion.${kind}.caption`) }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ t('conversion.inReais') }}</th>
            <th v-for="month in months" :key="month.short" scope="col">
              <abbr :title="month.long">{{ month.short }}</abbr>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{{ t('conversion.before') }}</th>
            <td v-for="(value, index) in baseline" :key="index">{{ number.format(value) }}</td>
          </tr>
          <tr>
            <th scope="row">{{ t('conversion.after') }}</th>
            <td v-for="(value, index) in projected" :key="index"
              :class="{ 'tight-month': index === lowestIndex, deficit: value < 0 }">
              {{ number.format(value) }}
            </td>
          </tr>
        </tbody>
      </table>

      <div class="demo-result" aria-live="polite" aria-atomic="true">
        <strong>{{ t(lowestAmount < 0 ? 'conversion.deficit' : 'conversion.surplus', {
          month: months[lowestIndex].long,
          amount: money(Math.abs(lowestAmount))
        }) }}</strong>
        <p>{{ t(`conversion.${kind}.detail${selected + 1}`) }}</p>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { reportConversion } from '@/services/LandingMetrics'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ kind: 'casa' | 'shared' | 'negocio' }>()
const { t, locale } = useI18n()
const selected = ref(0)
function selectOption(index: number) {
  if (index === selected.value) return
  selected.value = index
  reportConversion('demo_changed')
}
const householdBalances = [680, 260, 520, 510, 390, 460]
const businessBalances = [18000, 14000, 11000, 18000, 24000, 30000]
const baseline = computed(() => props.kind === 'negocio' ? businessBalances : householdBalances)
const installments = computed(() => selected.value === 0 ? 3 : 6)
const hireMonth = computed(() => selected.value === 0 ? 0 : 3)
const monthlyHireCost = 4500
const purchaseAmount = 1200

const number = computed(() => new Intl.NumberFormat(locale.value))
const currency = computed(() => new Intl.NumberFormat(locale.value, {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
}))
const money = (amount: number) => currency.value.format(amount)
const options = computed(() => props.kind === 'negocio'
  ? [t('conversion.negocio.hireNow'), t('conversion.negocio.hireLater')]
  : [3, 6].map(count => t('conversion.installments', { count, amount: money(purchaseAmount / count) })))
const months = computed(() => {
  const short = new Intl.DateTimeFormat(locale.value, { month: 'short', timeZone: 'UTC' })
  const long = new Intl.DateTimeFormat(locale.value, { month: 'long', timeZone: 'UTC' })
  return baseline.value.map((_, index) => {
    const date = new Date(Date.UTC(2026, index, 1))
    return { short: short.format(date).replace(/\.$/, ''), long: long.format(date) }
  })
})
const projected = computed(() => baseline.value.map((balance, index) => {
  if (props.kind === 'negocio') {
    return balance - Math.max(0, index - hireMonth.value + 1) * monthlyHireCost
  }
  return balance - (index < installments.value ? purchaseAmount / installments.value : 0)
}))
const lowestAmount = computed(() => Math.min(...projected.value))
const lowestIndex = computed(() => projected.value.indexOf(lowestAmount.value))
</script>

<style scoped>
.scenario-demo {
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: clamp(15px, 3vw, 29px);
  border-radius: 22px;
  background: #192c44;
  color: #f8f5ee;
  box-shadow: 0 18px 35px #192c4425;
}
.demo-heading { display: grid; gap: 4px; }
.demo-heading > span { color: #ffc789; font-size: .76rem; font-weight: 750; letter-spacing: .06em; text-transform: uppercase; }
.demo-heading h3 { margin: 0; color: inherit; font-size: clamp(1.2rem, 2.3vw, 1.6rem); line-height: 1.2; }
.demo-heading p, .demo-result p, .shared-person p { margin: 0; color: #d7e0ea; font-size: .91rem; line-height: 1.45; }
.demo-options { display: flex; flex-wrap: wrap; gap: 8px; }
.demo-options button {
  flex: 1 1 125px;
  min-height: 44px;
  padding: 6px 10px;
  border: 1px solid #91a3b7;
  border-radius: 10px;
  color: #f8f5ee;
  font: inherit;
  font-size: .92rem;
  font-weight: 700;
  cursor: pointer;
}
.demo-options button[aria-pressed='true'] { background: #ffe0b8; color: #242e3e; border-color: #ffe0b8; }
.demo-options button:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.demo-table { width: 100%; border-collapse: collapse; table-layout: fixed; text-align: center; font-variant-numeric: tabular-nums; }
.demo-table caption { caption-side: bottom; padding-top: 8px; color: #d7e0ea; font-size: .78rem; text-align: left; }
.demo-table th, .demo-table td { padding: 7px 1px; border-bottom: 1px solid #91a3b755; font-size: clamp(.67rem, 1.3vw, .92rem); }
.demo-table th:first-child { width: 17%; text-align: left; overflow-wrap: anywhere; }
.demo-table th { font-weight: 700; }
.demo-table abbr { text-decoration: none; }
.tight-month { background: #ffe0b8; color: #242e3e; font-weight: 800; }
.demo-table .deficit { color: #ffc4ba; }
.demo-table .tight-month.deficit { background: #ffd1c9; color: #751e20; }
.demo-result { padding: 12px 14px; border-left: 3px solid #ffc789; background: #fff1db13; border-radius: 0 10px 10px 0; }
.demo-result strong { display: block; margin-bottom: 3px; font-size: 1rem; }
.shared-demo { display: grid; gap: 16px; }
.shared-person { display: flex; align-items: center; gap: 12px; }
.shared-avatar { display: grid; place-items: center; min-width: 40px; height: 40px; border-radius: 50%; color: #242e3e; background: #b9e1dc; font-weight: 800; }
</style>
