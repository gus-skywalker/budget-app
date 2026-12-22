<template>
  <div class="verify-email-page">
    <div class="card">
      <h1>{{ t('conversion.verifyEmail.title') }}</h1>
      <div role="status">
        <p v-if="loading">{{ t('conversion.verifyEmail.loading') }}</p>
        <p v-else-if="success" class="success">{{ t('conversion.verifyEmail.success') }}</p>
        <p v-else class="error">{{ t(errorKey) }}</p>
      </div>

      <button type="button" class="btn" :disabled="loading" @click="goToLogin">
        {{ t('authentication.login.title') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import AuthService from '@/services/AuthService'
import { trackMetaEmailRegistration } from '@/services/MetaPixelService'
import { readPlanSignup } from '@/utils/planSignup'
import { readInviteAcceptanceContext } from '@/utils/inviteAcceptanceContext'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const loading = ref(true)
const success = ref(false)
const errorKey = ref('conversion.verifyEmail.error')

onMounted(async () => {
  const token = typeof route.query.token === 'string' ? route.query.token : ''
  if (!token) {
    loading.value = false
    errorKey.value = 'conversion.verifyEmail.missing'
    return
  }

  try {
    const response = await AuthService.verifyEmail(token)
    success.value = true
    const receipt = response.data?.registrationEventId
    if (typeof receipt === 'string' && route.name === 'verify-email') {
      // The Pixel must never read the email verification token from the page URL.
      void router.replace({ name: 'verify-email' }).then(failure => {
        if (!failure) return trackMetaEmailRegistration(receipt)
      }).catch(() => { /* Verification already succeeded. */ })
    }
  } catch (error: any) {
    const reason = error?.response?.data?.message || error?.response?.data?.error || ''
    if (String(reason).includes('TOKEN_EXPIRED')) {
      errorKey.value = 'conversion.verifyEmail.expired'
    } else if (String(reason).includes('INVALID_OR_USED_TOKEN')) {
      errorKey.value = 'conversion.verifyEmail.invalid'
    }
  } finally {
    loading.value = false
  }
})

const goToLogin = () => {
  const inviteContext = readInviteAcceptanceContext()
  const continuation = readPlanSignup('email')
  router.push({
    name: 'login',
    query: inviteContext?.redirect
      ? { redirect: inviteContext.redirect }
      : continuation ? { redirect: '/checkout', plan: continuation.plan } : undefined
  })
}
</script>

<style scoped>
.verify-email-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #e8ecf3 100%);
  padding: 24px;
}

.card {
  width: 100%;
  max-width: 520px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 28px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
}

h1 {
  margin: 0 0 12px;
  font-size: 1.6rem;
  color: #111827;
}

p {
  margin: 0 0 18px;
  color: #4b5563;
  line-height: 1.5;
}

.success {
  color: #166534;
}

.error {
  color: #b91c1c;
}

.btn {
  border: 0;
  border-radius: 8px;
  background: #2563eb;
  color: #fff;
  font-weight: 600;
  padding: 10px 16px;
  cursor: pointer;
}

.btn:hover {
  background: #1d4ed8;
}
</style>
