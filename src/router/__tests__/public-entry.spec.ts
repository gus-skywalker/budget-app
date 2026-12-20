import { beforeEach, describe, expect, it, vi } from 'vitest'
const store=vi.hoisted(()=>({isAuthenticated:false,getWorkspaces:[] as unknown[],isTenantMode:false,isTenantAdmin:false}))
vi.mock('@/plugins/userStore',()=>({useUserStore:()=>store}))
vi.mock('@/services/MetaPixelService',()=>({pauseMetaPixel:vi.fn(),trackMetaPixelPage:vi.fn()}))
vi.mock('@/services/LandingMetrics',()=>({observeLandingRender:vi.fn()}))
vi.mock('@/views/LandingPage.vue',()=>({default:{template:'<main>Landing</main>'}}))
vi.mock('@/views/SegmentLandingPage.vue',()=>({default:{template:'<main>Casa</main>'}}))
vi.mock('@/views/LoginView.vue',()=>({default:{template:'<main>Login</main>'}}))
vi.mock('@/views/DashboardView.vue',()=>({default:{template:'<main>Dashboard</main>'}}))
beforeEach(()=>{vi.resetModules();window.history.replaceState({},'','/');localStorage.clear();store.isAuthenticated=false;store.getWorkspaces=[];store.isTenantMode=false})
describe('public and protected route integration',()=>{
  it('opens the public landing even if session restoration would never finish',async()=>{
    const bootstrap=await import('@/services/SessionBootstrap');const restore=vi.fn(()=>new Promise<void>(()=>{}));bootstrap.configureSessionBootstrap(restore)
    const {default:router}=await import('../index');await router.push('/para-casa');expect(router.currentRoute.value.path).toBe('/para-casa');expect(restore).not.toHaveBeenCalled()
  })
  it('waits for restoration on a protected route instead of prematurely redirecting to login',async()=>{
    const bootstrap=await import('@/services/SessionBootstrap');let done!:()=>void;let notify!:()=>void
    const started=new Promise<void>(resolve=>{notify=resolve})
    bootstrap.configureSessionBootstrap(()=>new Promise<void>(resolve=>{done=resolve;notify()}))
    const {default:router}=await import('../index');const navigation=router.push('/dashboard')
    await started
    expect(router.currentRoute.value.path).toBe('/')
    store.isAuthenticated=true;store.getWorkspaces=[{}];store.isTenantMode=true;done();await navigation
    expect(router.currentRoute.value.path).toBe('/dashboard')
  })
  it('keeps the intended destination when restoration confirms an anonymous visitor',async()=>{
    const bootstrap=await import('@/services/SessionBootstrap');bootstrap.configureSessionBootstrap(async()=>{})
    const {default:router}=await import('../index');await router.push('/dashboard?view=month')
    expect(router.currentRoute.value.path).toBe('/login');expect(router.currentRoute.value.query.redirect).toBe('/dashboard?view=month')
  })
})
