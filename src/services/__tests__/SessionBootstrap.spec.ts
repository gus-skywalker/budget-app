import { beforeEach, describe, expect, it, vi } from 'vitest'
import { configureSessionBootstrap, ensureSessionRestored, isSessionIndependentPath } from '../SessionBootstrap'
describe('session restoration boundary', () => {
  beforeEach(() => configureSessionBootstrap(async () => {}))
  it('keeps marketing, legal and OAuth callbacks independent from the session network', () => {
    for (const path of ['/', '/para-casa', '/para-negocio','/landing','/cookie-policy','/blog/articles/test','/oauth2/redirect']) expect(isSessionIndependentPath(path)).toBe(true)
    for (const path of ['/dashboard','/checkout','/login','/app/blog','/planning/decide']) expect(isSessionIndependentPath(path)).toBe(false)
  })
  it('shares one in-flight restoration across guarded navigations', async () => {
    let done!: () => void
    const restore = vi.fn(() => new Promise<void>(resolve => { done=resolve }))
    configureSessionBootstrap(restore)
    const first = ensureSessionRestored(), second = ensureSessionRestored()
    expect(first).toBe(second)
    await Promise.resolve(); expect(restore).toHaveBeenCalledTimes(1)
    done(); await first; await ensureSessionRestored(); expect(restore).toHaveBeenCalledTimes(1)
  })
})
