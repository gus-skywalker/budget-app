import { describe, expect, it, vi } from 'vitest'
import { lazyVideo } from '../lazyVideo'
describe('landing preview videos',()=>{
  it('downloads only on viewport entry, pauses offscreen and disconnects on unmount',()=>{
    let callback!:IntersectionObserverCallback
    const observe=vi.fn(),disconnect=vi.fn()
    vi.stubGlobal('IntersectionObserver',class {constructor(fn:IntersectionObserverCallback){callback=fn} observe=observe;disconnect=disconnect})
    const video=document.createElement('video');video.dataset.src='/preview.mp4';video.play=vi.fn().mockResolvedValue(undefined);video.pause=vi.fn()
    ;(lazyVideo.mounted as Function)(video)
    expect(video.getAttribute('src')).toBeNull();expect(video.play).not.toHaveBeenCalled()
    callback([{isIntersecting:true} as IntersectionObserverEntry],{} as IntersectionObserver)
    expect(video.getAttribute('src')).toBe('/preview.mp4');expect(video.play).toHaveBeenCalledTimes(1)
    callback([{isIntersecting:false} as IntersectionObserverEntry],{} as IntersectionObserver);expect(video.pause).toHaveBeenCalledTimes(1)
    ;(lazyVideo.unmounted as Function)(video);expect(disconnect).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})
