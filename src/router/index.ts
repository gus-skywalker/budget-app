import { findPaidPlan, planCheckoutLocation } from '@/utils/planSignup'
import { publicLandingPaths, updateBlogMetadata } from '@/services/BlogMetadata'
import { createRouter, createWebHistory } from 'vue-router'
import { pauseMetaPixel, trackMetaPixelPage } from '@/services/MetaPixelService'
import { ensureSessionRestored, isSessionIndependentPath } from '@/services/SessionBootstrap'
import { nextTick } from 'vue'
import { observeLandingRender } from '@/services/LandingMetrics'
const LandingPage = () => import('@/views/LandingPage.vue')
const BlogView = () => import('@/views/BlogView.vue')
const BlogArticleView = () => import('@/views/BlogArticleView.vue')
const PlaybookHire = () => import('@/components/playbooks/PlaybookHire.vue')
const PlaybookPayNowOrInstallments = () => import('@/components/playbooks/PlaybookPayNowOrInstallments.vue')
const HomeView = () => import('@/views/HomeView.vue')
const WelcomeView = () => import('@/views/WelcomeView.vue')
const TransactionsView = () => import('@/views/TransactionsView.vue')
const DashboardView = () => import('@/views/DashboardView.vue')
const LoginView = () => import('@/views/LoginView.vue')
const SettingsView = () => import('@/views/SettingsView.vue')
const AccountsView = () => import('@/views/AccountsView.vue')
const CategoriesView = () => import('@/views/CategoriesView.vue')
const CashflowView = () => import('@/views/CashflowView.vue')
const PlanningBudgetView = () => import('@/views/PlanningBudgetView.vue')
const FinancialClosingPanelView = () => import('@/views/FinancialClosingPanelView.vue')
const FinancialClosingImportWizardView = () => import('@/views/FinancialClosingImportWizardView.vue')
const FinancialClosingRulesView = () => import('@/views/FinancialClosingRulesView.vue')
const FinancialClosingResultView = () => import('@/views/FinancialClosingResultView.vue')
const FinancialClosingDecisionView = () => import('@/views/FinancialClosingDecisionView.vue')
const ScenariosHubView = () => import('@/views/ScenariosHubView.vue')
const ScenarioBuilderView = () => import('@/views/ScenarioBuilderView.vue')
const ScenarioResultView = () => import('@/views/ScenarioResultView.vue')
const ScenarioEditorView = () => import('@/views/ScenarioEditorView.vue')
const DecisionsView = () => import('@/views/DecisionsView.vue')
const PublicDecisionView = () => import('@/views/PublicDecisionView.vue')
const InsightsView = () => import('@/views/InsightsView.vue')
const ActivityView = () => import('@/views/ActivityView.vue')
const SharedWithMeView = () => import('@/views/SharedWithMeView.vue')
const OAuth2Redirect = () => import('@/views/redirect_url/OAuth2Redirect.vue')
const PrivacyPolicy = () => import('@/components/compliance/PrivacyPolicy.vue')
const TermsOfUse = () => import('@/components/compliance/TermsOfUse.vue')
const CookiePolicy = () => import('@/components/compliance/CookiePolicy.vue')
const ForgotPassword = () => import('@/views/ForgotPassword.vue')
const ResetPassword = () => import('@/views/ResetPassword.vue')
const VerifyEmailView = () => import('@/views/VerifyEmailView.vue')
import { useUserStore } from '@/plugins/userStore'
const GoalView = () => import('@/views/GoalView.vue')
const StripeSuccess = () => import('@/views/redirect_url/StripeSuccess.vue')
const StripeCancel = () => import('@/views/redirect_url/StripeCancel.vue')
const ChoosePlan = () => import('@/views/ChoosePlan.vue')
const ReportView = () => import('@/views/ReportView.vue')
const InviteAcceptView = () => import('@/views/InviteAcceptView.vue')
const InviteDeclineView = () => import('@/views/InviteDeclineView.vue')
import { readInviteAcceptanceRedirect } from '@/utils/inviteAcceptanceContext'

const landingPaths = new Set([...publicLandingPaths, '/landing'])

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (!landingPaths.has(to.path) && !landingPaths.has(from.path)) return
    if (savedPosition) return savedPosition
    const section = to.hash ? document.getElementById(to.hash.slice(1)) : null
    if (section) return { el: section }
    if (to.path !== from.path) return { top: 0 }
  },
  routes: [
    // Isolated EV-01 design specimen: unavailable in production builds.
    ...(import.meta.env.DEV ? [{
      path: '/__visual-foundation',
      name: 'visual-foundation-preview',
      component: () => import('@/views/VisualFoundationPreview.vue'),
      meta: { hideAppChrome: true }
    }] : []),
    // PRINCIPAIS DO DOMÍNIO
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView,
      meta: { requiresAuth: true, requiresWorkspace: true, keepAlive: true }
    },
    {
      path: '/transactions',
      name: 'transactions',
      component: TransactionsView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/shared-with-me',
      name: 'shared-with-me',
      component: SharedWithMeView,
      meta: { requiresAuth: true }
    },
    {
      path: '/budget',
      redirect: { name: 'transactions' }
    },
    {
      path: '/accounts',
      name: 'accounts',
      component: AccountsView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/cashflow',
      name: 'cashflow',
      component: CashflowView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/report',
      alias: ['/reports', '/app/report', '/app/reports'],
      name: 'report',
      component: ReportView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    // PLANEJAMENTO E ANÁLISE
    {
      path: '/planning/budget',
      name: 'planning-budget',
      component: PlanningBudgetView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/financial-closings',
      name: 'planning-financial-closings',
      component: FinancialClosingPanelView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/financial-closings/legacy',
      name: 'planning-financial-closings-legacy',
      redirect: to => ({ name: 'planning-financial-closings', query: to.query })
    },
    {
      path: '/financial-closings/:closingId/imports/:reviewId',
      name: 'closing-import-wizard',
      component: FinancialClosingImportWizardView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/financial-closings/:closingId/imports/:reviewId/history',
      name: 'closing-publication-history',
      component: () => import('@/views/FinancialClosingPublicationHistoryView.vue'),
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/financial-closings/:closingId/rules',
      name: 'closing-rules',
      component: FinancialClosingRulesView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/financial-closings/:closingId/results',
      name: 'closing-result',
      component: FinancialClosingResultView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/financial-closings/:closingId/decisions',
      name: 'closing-decision',
      component: FinancialClosingDecisionView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    // Compatibility redirects only. New navigation must use the English routes above.
    {
      path: '/apuracoes/:closingId/importacoes/:reviewId',
      redirect: to => ({ name: 'closing-import-wizard', params: { ...to.params, reviewId: to.params.reviewId === 'nova' ? 'new' : to.params.reviewId }, query: to.query, hash: to.hash })
    },
    {
      path: '/apuracoes/:closingId/regras',
      redirect: to => ({ name: 'closing-rules', params: to.params, query: to.query, hash: to.hash })
    },
    {
      path: '/apuracoes/:closingId/resultado',
      redirect: to => ({ name: 'closing-result', params: to.params, query: to.query, hash: to.hash })
    },
    {
      path: '/apuracoes/:closingId/decisao',
      redirect: to => ({ name: 'closing-decision', params: to.params, query: to.query, hash: to.hash })
    },
    {
      path: '/planning/decide',
      name: 'planning-decision-start',
      component: () => import('@/views/DecisionStartView.vue'),
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/scenarios',
      name: 'planning-scenarios',
      component: ScenariosHubView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/scenarios/new',
      name: 'planning-scenarios-new',
      component: ScenarioBuilderView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/scenarios/debt/new',
      name: 'planning-scenarios-debt-new',
      component: () => import('@/views/DebtScenarioBuilderView.vue'),
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/scenarios/:id/edit',
      name: 'planning-scenarios-edit',
      component: ScenarioEditorView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/scenarios/debt/:id/edit',
      name: 'planning-scenarios-debt-edit',
      component: () => import('@/views/DebtScenarioBuilderView.vue'),
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/scenarios/:id',
      name: 'planning-scenarios-result',
      component: ScenarioResultView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/planning/goals',
      name: 'planning-goals',
      component: GoalView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/decisions',
      name: 'decisions',
      component: DecisionsView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/decision/:id',
      name: 'decision-detail',
      component: () => import('@/views/DecisionDetailView.vue'),
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/decision/:id/public',
      name: 'public-decision',
      component: PublicDecisionView,
      meta: { hideAppChrome: true }
    },
    {
      path: '/invite/accept',
      name: 'invite-accept',
      component: InviteAcceptView,
      meta: { hideAppChrome: true }
    },
    {
      path: '/invite/decline',
      name: 'invite-decline',
      component: InviteDeclineView,
      meta: { hideAppChrome: true }
    },
    {
      path: '/insights',
      name: 'insights',
      component: InsightsView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/activity',
      name: 'activity',
      component: ActivityView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    // CATEGORIAS
    {
      path: '/categories',
      name: 'categories',
      component: CategoriesView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    // SECUNDÁRIAS E AUTENTICAÇÃO
    {
      path: '/',
      name: 'landing',
      component: LandingPage
    },
    {
      path: '/landing',
      name: 'landing-alias',
      component: LandingPage
    },
    {
      path: '/para-casa',
      name: 'landing-casa',
      component: () => import('@/views/SegmentLandingPage.vue'),
      props: { segment: 'casa' }
    },
    {
      path: '/para-negocio',
      name: 'landing-negocio',
      component: () => import('@/views/SegmentLandingPage.vue'),
      props: { segment: 'negocio' }
    },
    {
      path: '/blog',
      name: 'blog',
      component: BlogView
    },
    {
      path: '/blog/articles/:slug',
      name: 'blog-article',
      component: BlogArticleView
    },
    {
      path: '/app/blog',
      name: 'blog-app',
      component: BlogView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/app/blog/articles/:slug',
      name: 'blog-app-article',
      component: BlogArticleView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/app/blog/playbooks/hire',
      name: 'blog-playbook-hire',
      component: PlaybookHire,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/app/blog/playbooks/pay-now-or-installments',
      name: 'blog-playbook-pay-now-or-installments',
      component: PlaybookPayNowOrInstallments,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/home',
      name: 'home',
      component: HomeView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/welcome',
      name: 'welcome',
      component: WelcomeView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/create-workspace',
      name: 'create-workspace',
      component: () => import('@/views/CreateWorkspaceView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/settings',
      name: 'settings',
      component: SettingsView,
      meta: { requiresAuth: true, requiresWorkspace: true }
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: ForgotPassword
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: ResetPassword
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: VerifyEmailView
    },
    {
      path: '/oauth2/redirect',
      name: 'oauth2redirect',
      component: OAuth2Redirect
    },
    {
      path: '/choose-plan',
      name: 'choose-plan',
      component: ChoosePlan
    },
    {
      path: '/subscription/success',
      name: 'payment-gateway-success',
      component: StripeSuccess
    },
    {
      path: '/subscription/cancel',
      name: 'payment-gateway-cancel',
      component: StripeCancel
    },
    {
      path: '/privacy-policy',
      name: 'privacy-policy',
      component: PrivacyPolicy
    },
    {
      path: '/terms-of-use',
      name: 'terms-of-use',
      component: TermsOfUse
    },
    {
      path: '/cookie-policy',
      name: 'cookie-policy',
      component: CookiePolicy
    },
    {
      path: '/checkout',
      name: 'checkout',
      component: () => import('@/views/CheckoutView.vue'),
      meta: { requiresAuth: true }
    },
    {
      path: '/select-workspace',
      name: 'select-workspace',
      component: () => import('@/views/SelectWorkspaceView.vue'),
      meta: { requiresAuth: true }
    }
  ]
})

// Revoke before any URL transition; resume only after a successful navigation.
router.beforeEach(() => { pauseMetaPixel() })
router.afterEach((to, _from, failure) => {
  if (!failure) {
    updateBlogMetadata(to.path)
    observeLandingRender(to.path, callback => { void nextTick(callback) })
  }
  trackMetaPixelPage(failure ? router.currentRoute.value.path : to.path)
})

router.beforeEach(async (to, from, next) => {
  if (!isSessionIndependentPath(to.path)) await ensureSessionRestored()
  const userStore = useUserStore()
  const isAuthenticated = userStore.isAuthenticated
  const workspaces = userStore.getWorkspaces || []
  const hasWorkspaces = workspaces.length > 0
  const pendingInviteRedirect = isAuthenticated ? readInviteAcceptanceRedirect() : null

  if (
    pendingInviteRedirect
    && to.name === 'create-workspace'
    && !String(to.fullPath || '').startsWith(pendingInviteRedirect)
  ) {
    next({ path: pendingInviteRedirect })
    return
  }

  if (to.name === 'landing' && isAuthenticated) {
    if (!hasWorkspaces) {
      next({ name: 'create-workspace', query: { redirect: '/decisions' } })
      return
    }
    if (!userStore.isTenantMode) {
      next({ name: 'select-workspace', query: { redirect: '/decisions' } })
      return
    }
    next({ name: 'decisions' })
    return
  }

  // Se requer autenticação e usuário não está autenticado
  if (to.meta.requiresAuth && !isAuthenticated) {
    // Salva os query params para redirecionamento após login
    const query = { ...to.query }
    if (to.path !== '/login') {
      query.redirect = to.fullPath
    }
    next({
      name: 'login',
      query: query
    })
    return
  }

  if (isAuthenticated && to.name === 'select-workspace' && !hasWorkspaces) {
    next({
      name: 'create-workspace',
      query: { redirect: (to.query.redirect as string) || '/decisions' }
    })
    return
  }

  // Workspace context is mandatory for main app flows.
  if (to.meta.requiresWorkspace && isAuthenticated) {
    if (!hasWorkspaces) {
      next({ name: 'create-workspace', query: { redirect: to.fullPath } })
      return
    }
    if (!userStore.isTenantMode) {
      next({ name: 'select-workspace', query: { redirect: to.fullPath } })
      return
    }
  }

  // Check admin role requirement
  if (to.meta.requiresAdmin && isAuthenticated) {
    if (!userStore.isTenantAdmin) {
      next({ name: 'decisions' })
      return
    }
  }

  // Ensure tenant context where required
  if (to.meta.requiresTenant && isAuthenticated) {
    if (!userStore.isTenantMode) {
      const hasWorkspacesForTenant = (userStore.getWorkspaces?.length || 0) > 0
      if (hasWorkspacesForTenant) {
        next({ name: 'select-workspace', query: { redirect: to.fullPath } })
      } else {
        next({ name: 'create-workspace', query: { redirect: to.fullPath } })
      }
      return
    }
  }

  // Se usuário está autenticado e tenta acessar login/oauth
  if (isAuthenticated && to.name === 'login') {
    const checkoutPlan = findPaidPlan(to.query.plan)
    if (checkoutPlan && to.query.redirect === '/checkout') {
      next(planCheckoutLocation(checkoutPlan.id))
      return
    }
    // Se há um redirecionamento especificado, use-o
    const redirect = to.query.redirect || '/decisions'
    const query = { ...to.query }
    delete query.redirect // Remove redirect da query
    next({
      path: redirect as string,
      query: query
    })
    return
  }

  next()
})

export default router
