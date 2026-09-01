import { describe, it, expect, beforeEach } from 'vitest'
import {
  createProject,
  createHistory,
  type Ctx,
  addNode,
  setBounds,
  setStyles,
  getPage,
  getNode,
} from '~/lib/builder'
import type { Node } from '~/lib/types'

function freshCtx(): Ctx {
  return {
    project: createProject('Test'),
    history: createHistory(),
  }
}

describe('position precision', () => {
  let ctx: Ctx
  let root: string
  let node: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = getPage(ctx.project).rootId
    node = addNode(ctx, { tag: 'div', styles: { width: '200px', height: '100px' } }, root)
  })

  it('setBounds sets exact pixel values', () => {
    setBounds(ctx, node.id, { x: 50, y: 75, w: 300, h: 200 })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.left).toBe('50px')
    expect(s.top).toBe('75px')
    expect(s.width).toBe('300px')
    expect(s.height).toBe('200px')
  })

  it('setBounds rounds fractional values', () => {
    setBounds(ctx, node.id, { x: 10.4, y: 20.6, w: 100.5, h: 200.4 })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.left).toBe('10px')
    expect(s.top).toBe('21px')
    expect(s.width).toBe('101px')
    expect(s.height).toBe('200px')
  })

  it('setBounds overwrites previous position (no accumulation)', () => {
    setBounds(ctx, node.id, { x: 10, y: 20, w: 100, h: 50 })
    setBounds(ctx, node.id, { x: 100, y: 200, w: 500, h: 400 })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.left).toBe('100px')
    expect(s.top).toBe('200px')
    expect(s.width).toBe('500px')
    expect(s.height).toBe('400px')
  })

  it('setBounds does not set left/top for img tags', () => {
    const img = addNode(ctx, { tag: 'img', styles: { width: '100px', height: '100px' } }, root)
    setBounds(ctx, img.id, { x: 50, y: 50, w: 200, h: 200 })
    const s = getNode(getPage(ctx.project), img.id)!.styles
    expect(s.left).toBeUndefined()
    expect(s.top).toBeUndefined()
    expect(s.width).toBe('200px')
    expect(s.height).toBe('200px')
  })

  it('setBounds no-op when values identical', () => {
    const histLen = ctx.history.past.length
    setBounds(ctx, node.id, { x: 0, y: 0, w: 200, h: 100 })
    expect(ctx.history.past.length).toBe(histLen)
  })
})

describe('style precision', () => {
  let ctx: Ctx
  let root: string
  let node: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = getPage(ctx.project).rootId
    node = addNode(ctx, { tag: 'div', styles: { fontSize: '16px' } }, root)
  })

  it('setStyles preserves existing styles when adding new ones', () => {
    setStyles(ctx, node.id, { color: '#ff0000' })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.fontSize).toBe('16px')
    expect(s.color).toBe('#ff0000')
  })

  it('setStyles overwrites only the specified key', () => {
    setStyles(ctx, node.id, { fontSize: '24px' })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.fontSize).toBe('24px')
  })

  it('setStyles handles multiple keys at once', () => {
    setStyles(ctx, node.id, { marginTop: '10px', marginBottom: '20px' })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.fontSize).toBe('16px')
    expect(s.marginTop).toBe('10px')
    expect(s.marginBottom).toBe('20px')
  })

  it('setStyles no-op when all values identical', () => {
    const histLen = ctx.history.past.length
    setStyles(ctx, node.id, { fontSize: '16px' })
    expect(ctx.history.past.length).toBe(histLen)
  })
})

describe('resize edge cases', () => {
  let ctx: Ctx
  let root: string

  beforeEach(() => {
    ctx = freshCtx()
    root = getPage(ctx.project).rootId
  })

  it('resize from zero-size works', () => {
    const node = addNode(ctx, { tag: 'div', styles: {} }, root)
    setBounds(ctx, node.id, { x: 0, y: 0, w: 100, h: 100 })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.width).toBe('100px')
    expect(s.height).toBe('100px')
  })

  it('resize to zero dimensions is allowed', () => {
    const node = addNode(ctx, { tag: 'div', styles: { width: '100px', height: '100px' } }, root)
    setBounds(ctx, node.id, { x: 0, y: 0, w: 0, h: 0 })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.width).toBe('0px')
    expect(s.height).toBe('0px')
  })

  it('resize with negative coordinates works', () => {
    const node = addNode(ctx, { tag: 'div', styles: { width: '50px', height: '50px' } }, root)
    setBounds(ctx, node.id, { x: -10, y: -20, w: 100, h: 100 })
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.left).toBe('-10px')
    expect(s.top).toBe('-20px')
  })

  it('rapid sequential resizes converge to final value', () => {
    const node = addNode(ctx, { tag: 'div', styles: { width: '100px', height: '100px' } }, root)
    for (let i = 1; i <= 10; i++) {
      setBounds(ctx, node.id, { x: i * 10, y: i * 10, w: 100 + i * 10, h: 100 + i * 10 })
    }
    const s = getNode(getPage(ctx.project), node.id)!.styles
    expect(s.left).toBe('100px')
    expect(s.top).toBe('100px')
    expect(s.width).toBe('200px')
    expect(s.height).toBe('200px')
  })
})

describe('history precision', () => {
  let ctx: Ctx
  let root: string
  let node: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = getPage(ctx.project).rootId
    node = addNode(ctx, { tag: 'div', styles: { width: '100px', height: '100px' } }, root)
  })

  it('operation records exact before/after for styles', () => {
    setStyles(ctx, node.id, { fontSize: '24px' })
    const op = ctx.history.past[ctx.history.past.length - 1][0] as any
    expect(op.kind).toBe('style')
    expect(op.before.fontSize).toBeUndefined()
    expect(op.after.fontSize).toBe('24px')
    expect(op.after.width).toBe('100px')
  })
})
