/** One restoration shared by all session-dependent navigations. Public entry pages never await it. */
let restore: () => Promise<void> = async () => {}
let pending: Promise<void> | undefined

export function configureSessionBootstrap(callback: () => Promise<void>) {
  restore = callback
  pending = undefined
}

export function ensureSessionRestored(): Promise<void> {
  pending ??= Promise.resolve().then(restore)
  return pending
}

export function isSessionIndependentPath(path: string): boolean {
  return ['/', '/landing', '/para-casa', '/para-negocio', '/privacy-policy', '/terms-of-use',
    '/cookie-policy', '/forgot-password', '/reset-password', '/verify-email', '/oauth2/redirect'].includes(path)
    || path === '/blog' || path.startsWith('/blog/articles/')
}
