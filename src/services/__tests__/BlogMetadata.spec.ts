import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('public blog metadata across route transitions', () => {
  beforeEach(() => {
    vi.resetModules()
    document.head.innerHTML = '<title>CoBudget</title><meta name="description" content="Site">'
  })

  it('replaces the previous article canonical and schema, then clears them on checkout', async () => {
    const { updateBlogMetadata } = await import('../BlogMetadata')
    updateBlogMetadata('/blog/articles/melhor-app-para-controle-de-gastos')
    expect(document.title).toContain('Controle de gastos em conjunto')
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1)
    updateBlogMetadata('/blog/articles/software-de-planejamento-financeiro')
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://cobudget.app/blog/articles/software-de-planejamento-financeiro'
    )
    expect(document.querySelectorAll('script[data-blog-schema]')).toHaveLength(1)
    expect(
      JSON.parse(document.querySelector('script[data-blog-schema]')!.textContent!).headline
    ).toBe('Como escolher um software de planejamento financeiro')
    updateBlogMetadata('/checkout')
    expect(document.querySelector('link[rel="canonical"]')).toBeNull()
    expect(document.querySelector('script[data-blog-schema]')).toBeNull()
    expect(document.title).toBe('CoBudget | Organize suas finanças com clareza')
  })

  it('does not label an unknown article as existing or leave noindex on the blog index', async () => {
    const { updateBlogMetadata } = await import('../BlogMetadata')
    updateBlogMetadata('/blog/articles/not-an-article')
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex')
    expect(document.querySelector('link[rel="canonical"]')).toBeNull()
    updateBlogMetadata('/blog')
    expect(document.querySelector('meta[data-blog-robots]')).toBeNull()
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'https://cobudget.app/blog'
    )
  })

  it('keeps tracking parameters out of canonical URLs and marks untranslated articles as Portuguese', async () => {
    const { getBlogMetadata, updateBlogMetadata } = await import('../BlogMetadata')
    const path = '/blog/articles/melhor-app-de-financas-pessoais/?utm_source=instagram#leitura'
    const metadata = getBlogMetadata(path, 'en')
    expect(metadata.canonical).toBe(
      'https://cobudget.app/blog/articles/melhor-app-de-financas-pessoais'
    )
    expect(metadata.schema?.inLanguage).toBe('pt-BR')
    expect(metadata.schema?.datePublished).toBe('2026-12-18T12:00:00.000Z')
    updateBlogMetadata(path, 'en')
    expect(document.querySelector('meta[property="og:locale"]')?.getAttribute('content')).toBe(
      'pt_BR'
    )
  })

  it('uses the displayed language for translated guides and removes stale article metadata on the index', async () => {
    const { getBlogMetadata, updateBlogMetadata } = await import('../BlogMetadata')
    const path = '/blog/articles/como-conectar-open-finance-e-verificar-transacoes'
    const english = getBlogMetadata(path, 'en')
    updateBlogMetadata(path, 'en')
    expect(document.title).toBe(english.title)
    expect(english.schema?.inLanguage).toBe('en')
    expect(document.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe(
      'article'
    )
    updateBlogMetadata('/blog')
    expect(document.querySelector('script[data-blog-schema]')).toBeNull()
    expect(document.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe(
      'website'
    )
    updateBlogMetadata('/blog/articles/missing/nested')
    expect(document.querySelector('meta[data-blog-robots]')?.getAttribute('content')).toBe(
      'noindex'
    )
    updateBlogMetadata('/choose-plan')
    expect(document.querySelector('meta[data-blog-robots]')).toBeNull()
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://cobudget.app/choose-plan')
  })
})
