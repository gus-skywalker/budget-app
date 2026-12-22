import { getBlogTemplateEntry } from '@/content/blogTemplates'

const SITE_TITLE = 'CoBudget | Organize suas finanças com clareza'
const SITE_DESCRIPTION = 'CoBudget ajuda você a organizar suas finanças com clareza.'
let active = false

/** Shared by the HTML build and client navigation. Ignore query strings and fragments. */
export function getBlogMetadata(url: string, locale = 'pt') {
  const path = url.split(/[?#]/, 1)[0]
  const articleMatch = path.match(/^\/blog\/articles\/([^/]+)\/?$/)
  const isIndex = /^\/blog\/?$/.test(path)
  const entry = articleMatch ? getBlogTemplateEntry(articleMatch[1], locale) : null
  const isBlog = path === '/blog' || path.startsWith('/blog/')
  // Migrated articles currently have a Portuguese edition only.
  const language =
    entry?.kind !== 'article' && locale.toLowerCase().startsWith('en') ? 'en' : 'pt-BR'
  const title = isIndex
    ? 'Blog CoBudget | Planejamento e decisões financeiras'
    : entry
      ? `${entry.title} | CoBudget`
      : isBlog
        ? 'Artigo não encontrado | CoBudget'
        : SITE_TITLE
  const description =
    entry?.excerpt ||
    (isIndex
      ? 'Guias e artigos sobre organização financeira, cenários e decisões em conjunto.'
      : SITE_DESCRIPTION)
  const canonical = isIndex
    ? 'https://cobudget.app/blog'
    : entry
      ? `https://cobudget.app/blog/articles/${entry.slug}`
      : null
  const schema =
    entry && canonical
      ? {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: entry.title,
          description: entry.excerpt,
          author: { '@type': 'Organization', name: 'CoBudget' },
          mainEntityOfPage: canonical,
          inLanguage: language,
          ...(entry.publishedAt ? { datePublished: entry.publishedAt } : {}),
          ...(entry.updatedAt ? { dateModified: entry.updatedAt } : {})
        }
      : null
  return { isBlog, title, description, canonical, language, schema }
}

/** Public blog metadata only; leave unrelated page metadata alone. */
export function updateBlogMetadata(path: string, locale = 'pt') {
  const { isBlog, title, description, canonical, language, schema } = getBlogMetadata(path, locale)
  if (!isBlog && !active) return
  active = isBlog
  document.title = title
  for (const [attribute, name, content] of [
    ['name', 'description', description],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['name', 'twitter:title', title],
    ['name', 'twitter:description', description],
    ['property', 'og:type', schema ? 'article' : 'website'],
    ['property', 'og:locale', language === 'en' ? 'en_US' : 'pt_BR']
  ]) {
    let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${name}"]`)
    if (!tag) {
      tag = document.createElement('meta')
      tag.setAttribute(attribute, name)
      document.head.append(tag)
    }
    tag.content = content
  }
  document.head.querySelector('link[rel="canonical"]')?.remove()
  document.head.querySelector('meta[property="og:url"]')?.remove()
  document.head.querySelector('meta[data-blog-robots]')?.remove()
  if (canonical) {
    const link = document.createElement('link')
    link.rel = 'canonical'
    link.href = canonical
    document.head.append(link)
    const og = document.createElement('meta')
    og.setAttribute('property', 'og:url')
    og.content = canonical
    document.head.append(og)
  } else if (isBlog) {
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex'
    robots.dataset.blogRobots = ''
    document.head.append(robots)
  }
  document.head.querySelector('script[data-blog-schema]')?.remove()
  if (schema) {
    const tag = document.createElement('script')
    tag.type = 'application/ld+json'
    tag.dataset.blogSchema = ''
    tag.textContent = JSON.stringify(schema)
    document.head.append(tag)
  }
}
