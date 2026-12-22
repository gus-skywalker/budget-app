<template>
  <div id="landing-page" class="conversion-page">
    <header class="conversion-header">
      <div class="conversion-shell conversion-header-row">
        <a class="conversion-brand" href="#top">
          <img src="/logo.jpg" width="34" height="34" alt="" />
          CoBudget
        </a>
        <nav class="conversion-nav" :aria-label="t('conversion.menu')">
          <a class="desktop-how" href="#how-it-works">{{ t('conversion.how') }}</a>
          <a href="#plans">{{ t('conversion.viewPlans') }}</a>
          <RouterLink :to="{ name: 'login' }">{{ t('authentication.login.title') }}</RouterLink>
        </nav>
      </div>
    </header>

    <main id="top">
      <section class="home-hero conversion-section">
        <div class="conversion-shell home-hero-grid">
          <div>
            <h1>{{ t('conversion.homeTitle') }}</h1>
            <p class="conversion-lead">{{ t('conversion.homeIntro') }}</p>
            <div id="entry-points" class="home-paths">
              <RouterLink
                v-for="path in paths" :key="path.route"
                class="home-path"
                @click="reportConversion(path.route === 'landing-casa' ? 'open_casa' : 'open_team')"
                :to="{ name: path.route, query: acquisitionQuery($route.query) }"
              >
                <v-icon :icon="path.icon" aria-hidden="true" />
                <span><strong>{{ t(path.label) }}</strong><small>{{ t(path.example) }}</small></span>
                <v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
              </RouterLink>
            </div>
          </div>
          <img class="home-photo" src="/landing-assets/hero-decision-impact.webp" width="1024" height="1024"
            fetchpriority="high" decoding="async" :alt="t('conversion.homeImage')" />
        </div>
      </section>

      <section id="demos" class="home-demos conversion-section">
        <div class="conversion-shell">
          <span id="testimonials" class="legacy-anchor" aria-hidden="true"></span>
          <h2>{{ t('conversion.homeDemos') }}</h2>
          <div class="home-demo-grid">
            <div class="demo-picker" role="group" :aria-label="t('conversion.demoOptions')">
              <button v-for="item in demos" :key="item.kind" type="button"
                :aria-pressed="demo === item.kind" @click="demo = item.kind">
                <v-icon :icon="item.icon" aria-hidden="true" />
                <span>{{ t(`conversion.${item.kind}.demoTitle`) }}</span>
              </button>
            </div>
            <ScenarioDemo :key="demo" :kind="demo" />
          </div>
        </div>
      </section>

      <section id="how-it-works" class="conversion-section">
        <div class="conversion-shell">
          <span id="about" class="legacy-anchor" aria-hidden="true"></span>
          <span id="benefits" class="legacy-anchor" aria-hidden="true"></span>
          <h2>{{ t('conversion.how') }}</h2>
          <ol class="home-steps">
            <li v-for="(step, index) in steps" :key="step.icon">
              <v-icon :icon="step.icon" aria-hidden="true" />
              <h3>{{ t(`landingPage.how.step${index + 1}Title`) }}</h3>
              <p>{{ t(`landingPage.how.step${index + 1}Desc`) }}</p>
            </li>
          </ol>
          <div id="ai">
            <TrustContextCard id="security" context="banking" compact />
          </div>
        </div>
      </section>

      <section id="plans" class="home-plans conversion-section">
        <div class="conversion-shell">
          <h2>{{ t('conversion.plansTitle') }}</h2>
          <p class="conversion-lead">{{ t('conversion.plansIntro') }}</p>
          <div class="conversion-action-row">
            <RouterLink class="conversion-button conversion-button--primary"
              @click="reportConversion('compare_plans')"
              :to="{ name: 'choose-plan', query: acquisitionQuery($route.query) }">
              {{ t('conversion.compare') }}
              <v-icon icon="mdi-arrow-right" size="18" aria-hidden="true" />
            </RouterLink>
          </div>
        </div>
      </section>

      <section id="contact" class="conversion-section">
        <div class="conversion-shell home-contact-grid">
          <div>
            <h2>{{ t('landingPage.contact.title') }}</h2>
            <p class="conversion-lead"><a href="mailto:contact@cobudget.app">contact@cobudget.app</a></p>
          </div>
          <form class="home-contact" @submit.prevent="handleSubmit">
            <label for="contact-name">{{ t('landingPage.contact.nameLabel') }}</label>
            <input id="contact-name" v-model="contactForm.name" autocomplete="name" required />
            <label for="contact-email">{{ t('landingPage.contact.emailLabel') }}</label>
            <input id="contact-email" v-model="contactForm.email" type="email" autocomplete="email" required />
            <label for="contact-message">{{ t('landingPage.contact.messageLabel') }}</label>
            <textarea id="contact-message" v-model="contactForm.message" rows="4" required></textarea>
            <button class="conversion-button conversion-button--primary" type="submit" :disabled="isSubmitting">
              {{ t(isSubmitting ? 'landingPage.contact.sending' : 'landingPage.contact.send') }}
            </button>
            <p v-if="contactFeedback" role="status">{{ contactFeedback }}</p>
          </form>
        </div>
      </section>
    </main>

    <footer class="conversion-footer">
      <div class="conversion-shell">
        <a href="#contact">{{ t('landingPage.nav.contact') }}</a>
        <RouterLink :to="{ name: 'blog' }">{{ t('contentExperience.common.blog') }}</RouterLink>
        <RouterLink to="/privacy-policy">{{ t('footer.privacy_policy') }}</RouterLink>
        <RouterLink to="/terms-of-use">{{ t('footer.terms_of_use') }}</RouterLink>
        <RouterLink to="/cookie-policy">{{ t('footer.cookie_policy') }}</RouterLink>
        <small>{{ t('landingPage.footer.copyright') }}</small>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { reportConversion } from '@/services/LandingMetrics'
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ScenarioDemo from '@/components/landing/ScenarioDemo.vue'
import TrustContextCard from '@/components/TrustContextCard.vue'
import NotificationService from '@/services/NotificationService'
import { parseApiError } from '@/utils/errorHandler'
import { acquisitionQuery } from '@/utils/planSignup'

const { t } = useI18n()
const paths = [
  { route: 'landing-casa', label: 'conversion.casaLink', example: 'conversion.casa.title', icon: 'mdi-home-heart' },
  { route: 'landing-negocio', label: 'conversion.teamLink', example: 'conversion.negocio.title', icon: 'mdi-chart-timeline-variant' },
]
const demos = [
  { kind: 'casa', icon: 'mdi-calculator-variant-outline' },
  { kind: 'shared', icon: 'mdi-account-group-outline' },
  { kind: 'negocio', icon: 'mdi-chart-timeline-variant' },
] as const
const demo = ref<(typeof demos)[number]['kind']>('casa')
const steps = [
  { icon: 'mdi-wallet-outline' },
  { icon: 'mdi-account-group-outline' },
  { icon: 'mdi-chart-line' },
]

const contactForm = reactive({ name: '', email: '', message: '' })
const contactFeedback = ref('')
const isSubmitting = ref(false)

async function handleSubmit() {
  if (isSubmitting.value) return
  contactFeedback.value = ''
  isSubmitting.value = true
  try {
    await NotificationService.sendContactForm({ ...contactForm })
    Object.assign(contactForm, { name: '', email: '', message: '' })
    contactFeedback.value = t('landingPage.contact.success')
  } catch (error) {
    contactFeedback.value = parseApiError(error, t('landingPage.contact.errorDefault'))
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style src="@/assets/styles/landingConversion.css"></style>

<style scoped>
.home-hero { background: radial-gradient(ellipse at 86% 3%, #f0d5b8, transparent 57%); }
.home-hero-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: clamp(24px, 6vw, 80px); align-items: center; }
.home-photo { display: block; width: 100%; height: auto; max-height: 470px; object-fit: cover; border-radius: 26px; }
.home-paths { display: grid; gap: 9px; margin-top: 25px; max-width: 540px; }
.home-path {
  display: grid; grid-template-columns: 25px 1fr auto; align-items: center; gap: 12px; padding: 12px 14px;
  border: 1px solid var(--conversion-line); border-radius: 12px; background: var(--conversion-white); text-decoration: none;
}
.home-path:hover { border-color: var(--conversion-orange); }
.home-path > .v-icon:first-child { color: var(--conversion-orange); }
.home-path strong, .home-path small { display: block; }
.home-path small { color: var(--conversion-muted); margin-top: 2px; }
.home-demos { background: #efeade; }
.home-demo-grid { margin-top: 24px; display: grid; grid-template-columns: minmax(185px, .42fr) minmax(0, 1fr); align-items: start; gap: 18px; }
.demo-picker { display: grid; gap: 8px; }
.demo-picker button {
  display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 10px 12px; border: 1px solid var(--conversion-line);
  background: var(--conversion-white); border-radius: 10px; color: var(--conversion-ink); text-align: left; font-weight: 700; cursor: pointer;
}
.demo-picker button[aria-pressed='true'] { background: var(--conversion-ink); color: #fff; border-color: var(--conversion-ink); outline-color: var(--conversion-orange); }
.home-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; list-style: none; padding: 0; margin: 24px 0; }
.home-steps li { padding: 18px; border: 1px solid var(--conversion-line); border-radius: 14px; background: var(--conversion-white); }
.home-steps h3 { margin: 9px 0 4px; }
.home-steps p { margin: 0; color: var(--conversion-muted); }
.legacy-anchor { display: block; height: 0; }
.home-plans { background: #f3e0cb; }
.home-contact-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.home-contact { display: grid; gap: 7px; }
.home-contact label { font-weight: 700; }
.home-contact input, .home-contact textarea { width: 100%; margin-bottom: 5px; padding: 9px 12px; border: 1px solid #9b9a93; border-radius: 8px; background: var(--conversion-white); color: inherit; }
.home-contact button { justify-self: start; }
@media (max-width: 750px) {
  .home-hero-grid, .home-demo-grid, .home-contact-grid { grid-template-columns: minmax(0, 1fr); }
  .home-photo { max-height: 280px; object-position: center 44%; }
  .demo-picker { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .demo-picker button { flex-direction: column; justify-content: center; text-align: center; font-size: .81rem; padding-inline: 4px; }
}
@media (max-width: 600px) {
  .desktop-how { display: none; }
  .home-steps { grid-template-columns: minmax(0, 1fr); }
}
</style>
