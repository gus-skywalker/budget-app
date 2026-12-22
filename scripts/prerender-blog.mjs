/* eslint-env node */
// Generate readable public blog HTML from the same entries used by the Vue views.
// Vue mounts normally; the HTML also serves readers/crawlers without JavaScript.
import { createServer } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = process.cwd()
// This build-time module loader does not need the client dependency scanner.
const vite = await createServer({
  root,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, ws: false, watch: null },
  appType: 'custom'
})
try {
  const { getBlogTemplateEntries } = await vite.ssrLoadModule('/src/content/blogTemplates.ts')
  const { getBlogMetadata, getLandingMetadata, publicLandingPaths } = await vite.ssrLoadModule('/src/services/BlogMetadata.ts')
  const entries = getBlogTemplateEntries('pt')
  if (new Set(entries.map((entry) => entry.slug)).size !== entries.length)
    throw new Error('Duplicate blog slug')
  const base = await readFile(resolve(root, 'dist/index.html'), 'utf8')
  const escape = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
    )
  const safePath = (path) =>
    typeof path === 'string' && /^\/(?!\/)[^\s<>"']*$/.test(path) ? path : '/blog'
  const origin = 'https://cobudget.app'
  const articlePath = (entry) => `/blog/articles/${entry.slug}`
  const style =
    '<style>.blog-prerender{max-width:1040px;margin:auto;padding:32px 20px 64px;color:#1a1a1a;font:18px/1.7 system-ui;background:#fbf8f2}.blog-prerender nav{display:flex;gap:24px}.blog-prerender h1{font-size:clamp(2rem,5vw,3.2rem);line-height:1.15}.blog-prerender section{margin:32px 0}.blog-prerender img,.blog-prerender video{max-width:100%;height:auto;border-radius:16px}.blog-prerender a{color:#205f63}.blog-prerender .excerpt{font-size:1.2rem}.blog-prerender .byline{font-size:.9rem}</style>'
  const header =
    '<nav aria-label="Navegação"><a href="/">CoBudget</a><a href="/blog">Blog</a><a href="/choose-plan">Conhecer os planos</a></nav>'
  const wrap = (content) => `<main class="blog-prerender">${header}${content}</main>`
  const page = (path, body) => {
    const { title, description, canonical } = getLandingMetadata(path) ?? getBlogMetadata(path, 'pt')
    const { schema } = getBlogMetadata(path, 'pt')
    if (!canonical) throw new Error(`Missing canonical for ${path}`)
    let html = base.replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(title)}</title>`)
    for (const [attr, key, value] of [
      ['name', 'description', description],
      ['property', 'og:title', title],
      ['property', 'og:description', description],
      ['name', 'twitter:title', title],
      ['name', 'twitter:description', description],
      ['property', 'og:type', schema ? 'article' : 'website']
    ]) {
      const re = new RegExp(`<meta ${attr}="${key}"[^>]*>`)
      if (!re.test(html)) throw new Error(`Missing base metadata: ${key}`)
      html = html.replace(re, `<meta ${attr}="${key}" content="${escape(value)}" />`)
    }
    const structured = schema
      ? `<script type="application/ld+json" data-blog-schema>${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`
      : ''
    html = html.replace(
      '</head>',
      `<link rel="canonical" href="${canonical}" /><meta property="og:url" content="${canonical}" />${structured}${body ? style : ''}</head>`
    )
    if (!html.includes('<div id="app"></div>')) throw new Error('Missing app mount point')
    return body ? html.replace('<div id="app"></div>', `<div id="app">${wrap(body)}</div>`) : html
  }
  for (const path of [...publicLandingPaths, '/landing']) {
    const file = path === '/' ? 'home.html' : `${path.slice(1)}.html`
    await writeFile(resolve(root, 'dist', file), page(path))
  }
  const routes = ['/blog']
  for (const entry of entries) {
    if (!/^[a-z0-9-]+$/.test(entry.slug)) throw new Error('Invalid blog slug')
    const path = articlePath(entry)
    const sections = entry.sections
      .map(
        (section) =>
          `<section><h2>${escape(section.title)}</h2><p>${escape(section.prompt)}</p>${section.bullets?.length ? `<ul>${section.bullets.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}${(section.media || []).map((media) => `<figure><img src="${escape(safePath(media.src))}" alt="${escape(media.alt)}" loading="lazy" />${media.caption ? `<figcaption>${escape(media.caption)}</figcaption>` : ''}</figure>`).join('')}</section>`
      )
      .join('')
    const body = `<article><h1>${escape(entry.title)}</h1><p class="excerpt">${escape(entry.excerpt)}</p><p class="byline">CoBudget · ${escape(entry.readTime)}${entry.updatedAt ? ` · Atualizado em <time datetime="${escape(entry.updatedAt)}">${escape(new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(entry.updatedAt)))}</time>` : ''}</p><p>${escape(entry.heroPrompt)}</p><p>${escape(entry.summaryPrompt)}</p><ul>${entry.takeaways.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>${entry.videoSrc ? `<video controls playsinline preload="none" src="${escape(safePath(entry.videoSrc))}" poster="${escape(safePath(entry.videoPoster || ''))}"></video>` : ''}${entry.downloadUrl ? `<p><a href="${escape(safePath(entry.downloadUrl))}" download>${escape(entry.downloadLabel || 'Baixar')}</a></p>` : ''}${sections}<p><a href="${escape(safePath(entry.ctaPath))}">${escape(entry.ctaLabel)}</a></p></article>`
    const dir = resolve(root, 'dist', path.slice(1))
    await mkdir(dir, { recursive: true })
    await writeFile(resolve(dir, 'index.html'), page(path, body))
    routes.push(path)
  }
  const cards = entries
    .map(
      (entry) =>
        `<section><h2><a href="${articlePath(entry)}">${escape(entry.title)}</a></h2><p>${escape(entry.excerpt)}</p></section>`
    )
    .join('')
  await mkdir(resolve(root, 'dist/blog'), { recursive: true })
  await writeFile(
    resolve(root, 'dist/blog/index.html'),
    page(
      '/blog',
      `<h1>Blog CoBudget</h1><p>Organização financeira, cenários e decisões em conjunto.</p><div id="posts">${cards}</div>`
    )
  )
  await writeFile(
    resolve(root, 'dist/blog-sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((path) => `<url><loc>${origin}${path}</loc></url>`).join('')}</urlset>\n`
  )
  await writeFile(
    resolve(root, 'dist/robots.txt'),
    'User-agent: *\nAllow: /blog\nDisallow: /app/\nSitemap: https://cobudget.app/blog-sitemap.xml\n'
  )
  console.log(`Prerendered ${routes.length} public blog routes from shared content.`)
} finally {
  await vite.close()
}
