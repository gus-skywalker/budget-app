import type { ObjectDirective } from 'vue'
const observers = new WeakMap<HTMLVideoElement, IntersectionObserver>()
/** Preview videos compete with the hero only when actually visible. Click-to-expand remains available. */
export const lazyVideo: ObjectDirective<HTMLVideoElement> = {
  mounted(video) {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (connection?.saveData || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const source = video.dataset.src
          if (!source) return
          if (!video.getAttribute('src')) video.src = source
          void video.play().catch(() => { /* Poster and click-to-expand work when autoplay is blocked. */ })
        } else video.pause()
      }
    }, { threshold: 0.1 })
    observers.set(video, observer)
    observer.observe(video)
  },
  unmounted(video) { observers.get(video)?.disconnect(); observers.delete(video) }
}
