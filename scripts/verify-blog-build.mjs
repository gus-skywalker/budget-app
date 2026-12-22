/* eslint-env node */
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

const dist = resolve('dist')
const sitemap = new JSDOM(await readFile(resolve(dist, 'blog-sitemap.xml'), 'utf8'), {
  contentType: 'application/xml'
}).window.document
const paths = [...sitemap.querySelectorAll('loc')].map((node) => new URL(node.textContent).pathname)
assert.equal(new Set(paths).size, paths.length, 'Duplicate sitemap URL')
const required = [
  'melhor-app-de-financas-pessoais',
  'melhor-app-para-controle-de-gastos',
  'software-de-planejamento-financeiro',
  'melhor-app-para-controle-de-gastos-gratuito'
]
for (const slug of required)
  assert(paths.includes(`/blog/articles/${slug}`), `Legacy article missing: ${slug}`)
let images = 0
let mediaFiles = 0
const pages = new Map()
for (const path of paths) {
  const file = resolve(dist, path.slice(1), 'index.html')
  const html = await readFile(file, 'utf8')
  const document = new JSDOM(html).window.document
  pages.set(path, document)
  assert.equal(document.querySelectorAll('h1').length, 1, path)
  assert.equal(document.querySelectorAll('link[rel="canonical"]').length, 1, path)
  assert.equal(document.querySelector('link[rel="canonical"]').href, `https://cobudget.app${path}`)
  assert(document.querySelector('#app main').textContent.trim().length > 200, path)
  assert.equal(document.querySelectorAll('meta[property="og:url"]').length, 1, path)
  assert.equal(
    document.querySelector('meta[property="og:url"]').content,
    `https://cobudget.app${path}`
  )
  assert(!document.querySelector('meta[name="robots"]')?.content.includes('noindex'), path)
  if (path !== '/blog') {
    assert(document.querySelectorAll('article h2').length >= 2, path)
    const schema = JSON.parse(
      document.querySelector('script[type="application/ld+json"]').textContent
    )
    assert.equal(schema.mainEntityOfPage, `https://cobudget.app${path}`)
    assert.equal(schema.inLanguage, 'pt-BR', path)
    assert.equal(schema.headline, document.querySelector('h1').textContent, path)
    assert.equal(document.querySelector('meta[property="og:title"]').content, document.title)
  }
  for (const element of document.querySelectorAll(
    '#app video[src], #app video[poster], #app a[download]'
  )) {
    for (const attribute of ['src', 'poster', 'href']) {
      const value = element.getAttribute(attribute)
      if (!value) continue
      assert(value.startsWith('/'), value)
      assert((await stat(resolve(dist, value.slice(1)))).isFile(), value)
      mediaFiles++
    }
  }
  for (const link of document.querySelectorAll('#app a[href^="/blog/articles/"]')) {
    assert(paths.includes(link.getAttribute('href')), link.href)
  }
  for (const style of document.querySelectorAll('link[rel="stylesheet"]')) {
    assert(style.getAttribute('href').startsWith('/assets/'), style.href)
    assert((await stat(resolve(dist, style.getAttribute('href').slice(1)))).isFile(), style.href)
  }
  for (const image of document.querySelectorAll('#app img')) {
    assert(image.getAttribute('src').startsWith('/blog-assets/'), image.src)
    assert((await stat(resolve(dist, image.getAttribute('src').slice(1)))).isFile(), image.src)
    images++
  }
  for (const script of document.querySelectorAll('script[src]')) {
    assert(script.getAttribute('src').startsWith('/assets/'), script.src)
    assert((await stat(resolve(dist, script.getAttribute('src').slice(1)))).isFile(), script.src)
  }
  assert(!/trycrush|\/_next\//i.test(document.querySelector('#app').innerHTML), path)
}
const origin = process.argv[2]
if (origin) {
  for (const path of paths) {
    const response = await fetch(new URL(path, origin), { redirect: 'manual' })
    assert.equal(response.status, 200, path)
    assert(response.headers.get('content-type')?.includes('text/html'), path)
    const document = new JSDOM(await response.text()).window.document
    assert.equal(
      document.querySelector('h1')?.textContent,
      pages.get(path).querySelector('h1').textContent,
      path
    )
    assert.equal(
      document.querySelector('link[rel="canonical"]')?.href,
      `https://cobudget.app${path}`
    )
    if (path !== '/blog') {
      const slash = await fetch(new URL(`${path}/`, origin), { redirect: 'manual' })
      assert.equal(slash.status, 301, `${path}/`)
      assert.equal(new URL(slash.headers.get('location'), origin).pathname, path)
    }
    for (const image of document.querySelectorAll('#app img')) {
      const asset = await fetch(new URL(image.getAttribute('src'), origin))
      assert.equal(asset.status, 200, image.src)
      assert(asset.headers.get('content-type')?.startsWith('image/'), image.src)
      await asset.body?.cancel()
    }
  }
  for (const path of [
    '/blog/articles/unknown-article',
    '/blog/articles/unknown-article/',
    '/blog/articles/unknown/nested',
    '/blog/articles',
    '/blog/articles/',
    '/blog/missing',
    '/blog-assets/missing.webp'
  ]) {
    assert.equal((await fetch(new URL(path, origin), { redirect: 'manual' })).status, 404, path)
  }
  const slash = await fetch(new URL('/blog/', origin), { redirect: 'manual' })
  assert.equal(slash.status, 301)
  assert.equal(new URL(slash.headers.get('location'), origin).pathname, '/blog')
  assert.equal((await fetch(new URL('/choose-plan', origin))).status, 200)
}
console.log(
  JSON.stringify({
    state: 'BLOG_BUILD_VERIFIED',
    routes: paths.length,
    migratedArticles: required.length,
    localImagesChecked: images,
    localMediaFilesChecked: mediaFiles,
    httpChecked: Boolean(origin)
  })
)
