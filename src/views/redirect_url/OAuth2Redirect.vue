<template>
  <div>Redirecting...</div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useUserStore } from '@/plugins/userStore'
import { useRouter } from 'vue-router'
import AuthService from '@/services/AuthService'
import { trackMetaOAuthRegistration } from '@/services/MetaPixelService'
import { updateI18nLocale } from '@/i18n'
import { readPlanSignup, rememberPlanSignup } from '@/utils/planSignup'
import OnboardingOrchestrator from '@/services/OnboardingOrchestrator'
import { readInviteAcceptanceContext, readInviteAcceptanceRedirect } from '@/utils/inviteAcceptanceContext'

const router = useRouter()
const userStore = useUserStore()

const extractTokenFromUrl = async () => {
  const urlParams = new URLSearchParams(window.location.search)
  const oauthError = urlParams.get('error')
  const purgeAfter = urlParams.get('purgeAfter')
  let token = urlParams.get('accessToken')
  const inviteContext = readInviteAcceptanceContext()
  const continuation = readPlanSignup('google')
  const redirect = readInviteAcceptanceRedirect() || (continuation ? '/checkout' : urlParams.get('redirect'))
  const plan = continuation?.plan ?? urlParams.get('plan')
  const loginQuery = continuation
    ? { redirect: '/checkout', plan: continuation.plan, signup: continuation.signup ? 'true' : undefined }
    : {}

  if (oauthError) {
    await router.replace({
      name: 'login',
      query: {
        ...loginQuery,
        oauthError,
        purgeAfter: purgeAfter || undefined
      }
    })
    rememberPlanSignup('google', undefined)
    return
  }

  try {
    if (!token) {
      const bootstrap = await AuthService.bootstrapSession()
      token = bootstrap?.data?.accessToken || null
    }

    if (token) {
      userStore.setToken(token)
      userStore.setAuth(true)
      userStore.syncFromToken(token)

      // Old callbacks can carry an access token. Never let marketing observe that URL.
      if (urlParams.has('accessToken')) window.history.replaceState(window.history.state, '', '/oauth2/redirect')
      try {
        const receipt = await AuthService.consumeOAuthRegistrationReceipt()
        if (receipt?.data?.eventId) await trackMetaOAuthRegistration(receipt.data.eventId)
      } catch { /* Optional conversion monitoring must not prevent OAuth login. */ }

      const res = await AuthService.userTokenInfo()
      const userLanguage = res.data.language || userStore.getLanguage || 'PT'

      userStore.setUser({
        id: res.data.id,
        username: res.data.username,
        email: res.data.email,
        language: userLanguage,
        authProvider: res.data.authProvider,
        isFederatedAccount: res.data.isFederatedAccount,
        workspaces: userStore.getWorkspaces
      })

      await updateI18nLocale(userLanguage)

      if (inviteContext?.token && inviteContext?.redirect) {
        await router.replace(inviteContext.redirect)
        return
      }

      await userStore.reconcileWorkspaceContext()
      await userStore.hydrateWorkspaceDetailsFromBudget()

      const onboarding = await OnboardingOrchestrator.resolvePostAuthRoute({
        router,
        userStore,
        redirect,
        plan,
        defaultRedirect: '/dashboard'
      })
      await router.replace(onboarding.route)
      return
    }

    await router.replace({ name: 'login', query: loginQuery })
  } catch (error) {
    console.error('Erro no OAuth2 redirect:', error)
    await router.replace({ name: 'login', query: loginQuery })
  } finally {
    rememberPlanSignup('google', undefined)
  }
}

onMounted(() => {
  extractTokenFromUrl()
})
</script>
