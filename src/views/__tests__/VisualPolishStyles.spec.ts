import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { compileStyle, parse } from '@vue/compiler-sfc'
import choosePlanSource from '@/views/ChoosePlan.vue?raw'
import blogSource from '@/views/BlogView.vue?raw'
import workspaceSource from '@/views/SelectWorkspaceView.vue?raw'
import notificationSource from '@/components/NotificationBellDropdown.vue?raw'

function compiledStyle(source: string, filename: string): string {
  const { descriptor } = parse(source)
  const style = descriptor.styles.find(block => !block.src)
  if (!style) throw new Error(`Missing inline styles in ${filename}`)

  const { code, errors } = compileStyle({
    source: style.content,
    filename,
    id: 'visual-polish-test',
    scoped: true,
  })
  expect(errors).toEqual([])
  return code
}

describe('light visual polish stays within its intended pages', () => {
  it('keeps plan card styling scoped and the shared palette within public conversion pages', () => {
    const css = compiledStyle(choosePlanSource, 'ChoosePlan.vue')
    const conversionStyles = readFileSync('src/assets/styles/landingConversion.css', 'utf8')
    expect(css).toContain('.plan-card[data-v-visual-polish-test]')
    expect(conversionStyles).toContain('.conversion-page {')
    expect(conversionStyles).toContain('.conversion-page .conversion-button--primary')
    expect(conversionStyles).not.toMatch(/(?:^|})\s*\.v-theme--light\s*\{/m)
  })

  it('limits the blog accents to its authenticated route', () => {
    const css = compiledStyle(blogSource, 'BlogView.vue')
    expect(css).toContain('.v-theme--light #blog-page.blog-page--app .hero__copy')
    expect(css).toContain('.v-theme--dark #blog-page.blog-page--app')
    expect(css).not.toMatch(/(?:^|})\s*\.v-theme--light\s*\{/m)
    expect(css).not.toMatch(/(?:^|})\s*\.v-theme--dark\s*\{/m)
  })

  it('keeps the workspace selector light and dark styles separate', () => {
    const css = compiledStyle(workspaceSource, 'SelectWorkspaceView.vue')
    expect(css).toContain('.v-theme--light .select-workspace-view .gradient-card')
    expect(css).toContain('.select-workspace-view[data-v-visual-polish-test]')
  })

  it('does not recolor the entire dark app for an empty notification state', () => {
    const css = compiledStyle(notificationSource, 'NotificationBellDropdown.vue')
    expect(css).toContain('.v-theme--dark .notification-empty__illustration')
    expect(css).not.toMatch(/(?:^|})\s*\.v-theme--dark\s*\{/m)
  })
})
