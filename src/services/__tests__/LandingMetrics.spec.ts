import { beforeEach, describe, expect, it, vi } from 'vitest'
beforeEach(()=> {vi.resetModules();vi.unstubAllEnvs();vi.stubEnv('VITE_API_BASE_URL','https://api.cobudget.app/api');vi.stubGlobal('location',new URL('https://cobudget.app/?fbclid=private&email=secret'));vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true}));vi.stubGlobal('requestAnimationFrame',(fn:()=>void)=>{fn();return 1})})
describe('aggregate operational monitoring',()=>{
  it('counts render and health without sending URL, cookies, referrer, or persistent IDs',async()=>{
    const m=await import('../LandingMetrics'); m.observeLandingRender('/',callback=>callback());m.reportLandingSignal('sdk_failed');m.reportLandingSignal('sdk_failed')
    expect(fetch).toHaveBeenCalledTimes(2)
    for(const [,options] of vi.mocked(fetch).mock.calls){
      expect(options).toMatchObject({credentials:'omit',referrerPolicy:'no-referrer'})
      const body=JSON.parse(String(options!.body));expect(Object.keys(body).every(k=>['route','event','durationMs'].includes(k))).toBe(true)
      expect(JSON.stringify(body)).not.toMatch(/fbclid|email|secret|cookie|userId/)
    }
  })
  it('does not report private routes and invalidates work scheduled on a previous public page',async()=>{
    const m=await import('../LandingMetrics');let pending!:()=>void
    m.observeLandingRender('/',callback=>{pending=callback});m.observeLandingRender('/transactions',callback=>callback());pending();m.reportLandingSignal('sdk_loaded')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('never sends from preview hosts or when disabled',async()=>{
    const m=await import('../LandingMetrics');vi.stubGlobal('location',new URL('http://localhost:5173/'));m.observeLandingRender('/',callback=>callback());expect(fetch).not.toHaveBeenCalled()
    vi.stubGlobal('location',new URL('https://cobudget.app/'));vi.stubEnv('VITE_LANDING_METRICS_ENABLED','false');m.reportLandingSignal('sdk_loaded');expect(fetch).not.toHaveBeenCalled()
  })
})

describe('browser paint metrics',()=>{
  it('reports FCP and the final LCP as aggregate durations without recording elements or URLs',async()=>{
    const callbacks=new Map<string,PerformanceObserverCallback>()
    vi.stubGlobal('PerformanceObserver',class {
      callback:PerformanceObserverCallback
      constructor(callback:PerformanceObserverCallback){this.callback=callback}
      observe(options:PerformanceObserverInit){callbacks.set(options.type!,this.callback)}
      disconnect(){}
    })
    const m=await import('../LandingMetrics');m.observeLandingRender('/',callback=>callback())
    callbacks.get('paint')!({getEntries:()=>[{entryType:'paint',name:'first-contentful-paint',startTime:900}]} as PerformanceObserverEntryList,{} as PerformanceObserver)
    callbacks.get('largest-contentful-paint')!({getEntries:()=>[{entryType:'largest-contentful-paint',startTime:2200}]} as PerformanceObserverEntryList,{} as PerformanceObserver)
    window.dispatchEvent(new Event('pagehide'))
    const bodies=vi.mocked(fetch).mock.calls.map(([,options])=>JSON.parse(String(options!.body)))
    expect(bodies).toContainEqual({route:'/',event:'fcp',durationMs:900})
    expect(bodies).toContainEqual({route:'/',event:'lcp',durationMs:2200})
    expect(JSON.stringify(bodies)).not.toMatch(/element|fbclid|email|userId/)
    vi.unstubAllGlobals()
  })
})
