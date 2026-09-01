import { describe, it, expect, beforeEach } from 'vitest'
import {
  createProject,
  createHistory,
  type Ctx,
  addNode,
  getPage,
} from '~/lib/builder'
import { exportHtml, exportVue, exportNodeInline } from '~/lib/export'

function freshCtx(): Ctx {
  return {
    project: createProject('Test'),
    history: createHistory(),
  }
}

function buildSamplePage(): Ctx {
  const ctx = freshCtx()
  const root = getPage(ctx.project).rootId
  const section = addNode(ctx, {
    tag: 'section',
    label: 'Hero',
    styles: { padding: '32px', backgroundColor: '#f0f0f0' },
  }, root)
  addNode(ctx, {
    tag: 'h2',
    label: 'Title',
    text: 'Hello World',
    styles: { fontSize: '28px', color: '#1a1a1a' },
  }, section.id)
  addNode(ctx, {
    tag: 'p',
    label: 'Subtitle',
    text: 'Lorem ipsum <dolor>',
    styles: { fontSize: '16px' },
  }, section.id)
  addNode(ctx, {
    tag: 'button',
    label: 'CTA',
    text: 'Get Started',
    styles: { backgroundColor: '#4f46e5', color: '#fff' },
  }, section.id)
  return ctx
}

describe('exportHtml', () => {
  it('includes doctype and html lang', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('<!doctype html>')
    expect(html).toContain('<html lang="en">')
  })

  it('includes viewport meta', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('viewport')
    expect(html).toContain('width=device-width')
  })

  it('includes page name as title', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('<title>Home</title>')
  })

  it('renders nested elements', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('<section')
    expect(html).toContain('<h2')
    expect(html).toContain('<p')
    expect(html).toContain('<button')
  })

  it('renders text content', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('Hello World')
    expect(html).toContain('Get Started')
  })

  it('renders inline styles in kebab-case', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('font-size: 28px')
    expect(html).toContain('background-color: #f0f0f0')
  })

  it('escapes HTML entities in text', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('Lorem ipsum &lt;dolor&gt;')
    expect(html).not.toContain('<dolor>')
  })

  it('renders void elements self-closing', () => {
    const ctx = freshCtx()
    const root = getPage(ctx.project).rootId
    addNode(ctx, { tag: 'img', props: { alt: 'Photo', src: 'test.png' } }, root)
    const html = exportHtml(getPage(ctx.project))
    expect(html).toContain('<img')
    expect(html).toContain('/>')
  })

  it('renders hr as void', () => {
    const ctx = freshCtx()
    const root = getPage(ctx.project).rootId
    addNode(ctx, { tag: 'hr' }, root)
    const html = exportHtml(getPage(ctx.project))
    expect(html).toContain('<hr')
  })

  it('includes CSS reset in head', () => {
    const html = exportHtml(getPage(buildSamplePage().project))
    expect(html).toContain('box-sizing')
    expect(html).toContain('margin:0')
  })

  it('renders attributes from props', () => {
    const ctx = freshCtx()
    const root = getPage(ctx.project).rootId
    addNode(ctx, { tag: 'a', text: 'Link', props: { href: 'https://example.com' } }, root)
    const html = exportHtml(getPage(ctx.project))
    expect(html).toContain('href="https://example.com"')
  })

  it('empty page still produces valid HTML', () => {
    const html = exportHtml(getPage(freshCtx().project))
    expect(html).toContain('<!doctype html>')
    expect(html).toContain('<body>')
    expect(html).toContain('</body>')
  })
})

describe('exportVue', () => {
  it('includes script setup', () => {
    const vue = exportVue(getPage(buildSamplePage().project))
    expect(vue).toContain('<script setup lang="ts">')
  })

  it('includes template', () => {
    const vue = exportVue(getPage(buildSamplePage().project))
    expect(vue).toContain('<template>')
    expect(vue).toContain('</template>')
  })

  it('includes scoped style', () => {
    const vue = exportVue(getPage(buildSamplePage().project))
    expect(vue).toContain('<style scoped>')
  })

  it('wraps content in main', () => {
    const vue = exportVue(getPage(buildSamplePage().project))
    expect(vue).toContain('<main>')
    expect(vue).toContain('</main>')
  })

  it('renders nested elements', () => {
    const vue = exportVue(getPage(buildSamplePage().project))
    expect(vue).toContain('<section')
    expect(vue).toContain('<h2')
  })

  it('renders inline styles', () => {
    const vue = exportVue(getPage(buildSamplePage().project))
    expect(vue).toContain('font-size: 28px')
  })
})

describe('exportNodeInline', () => {
  it('renders a single node', () => {
    const page = getPage(buildSamplePage().project)
    const sectionId = page.nodes[page.rootId].children[0]
    const inline = exportNodeInline(page, sectionId)
    expect(inline).toContain('<section')
    expect(inline).toContain('<h2')
    expect(inline).toContain('Hello World')
  })

  it('returns empty string for missing node', () => {
    expect(exportNodeInline(getPage(buildSamplePage().project), 'ghost')).toBe('')
  })

  it('renders leaf node with text', () => {
    const ctx = freshCtx()
    const root = getPage(ctx.project).rootId
    const p = addNode(ctx, { tag: 'p', text: 'Just text' }, root)
    const inline = exportNodeInline(getPage(ctx.project), p.id)
    expect(inline).toContain('<p')
    expect(inline).toContain('Just text')
    expect(inline).toContain('</p>')
  })
})
