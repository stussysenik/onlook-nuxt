import { describe, it, expect, beforeEach } from 'vitest'
import {
  createProject,
  createHistory,
  createNode,
  type Ctx,
} from '~/lib/builder'
import type { Node } from '~/lib/types'
import * as B from '~/lib/builder'

function freshCtx(): Ctx {
  return {
    project: createProject('Test'),
    history: createHistory(),
  }
}

function rootId(ctx: Ctx): string {
  return B.getPage(ctx.project).rootId
}

describe('factories', () => {
  it('createNode fills defaults', () => {
    const n = B.createNode({ tag: 'div' })
    expect(n.id).toMatch(/^n_/)
    expect(n.tag).toBe('div')
    expect(n.label).toBe('div')
    expect(n.children).toEqual([])
    expect(n.parentId).toBeNull()
    expect(n.locked).toBe(false)
    expect(n.hidden).toBe(false)
    expect(n.props).toEqual({})
    expect(n.styles).toEqual({})
  })

  it('createNode respects overrides', () => {
    const n = B.createNode({
      tag: 'h2',
      label: 'Title',
      text: 'Hello',
      styles: { fontSize: '28px' },
      props: { id: 'hero' },
      locked: true,
    })
    expect(n.label).toBe('Title')
    expect(n.text).toBe('Hello')
    expect(n.styles.fontSize).toBe('28px')
    expect(n.props.id).toBe('hero')
    expect(n.locked).toBe(true)
  })

  it('createPage has a root node with flex column styles', () => {
    const p = B.createPage('Home')
    expect(p.name).toBe('Home')
    const root = p.nodes[p.rootId]
    expect(root).toBeDefined()
    expect(root.tag).toBe('main')
    expect(root.styles.display).toBe('flex')
    expect(root.styles.flexDirection).toBe('column')
    expect(root.children).toEqual([])
  })

  it('createProject has one active page', () => {
    const proj = createProject('My Site')
    expect(proj.name).toBe('My Site')
    expect(Object.keys(proj.pages)).toHaveLength(1)
    expect(proj.activePageId).toBe(Object.keys(proj.pages)[0])
  })
})

describe('tree queries', () => {
  let ctx: Ctx
  let root: string
  let section: Node
  let heading: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
    section = B.addNode(ctx, { tag: 'section', label: 'Hero' }, root)
    heading = B.addNode(ctx, { tag: 'h2', label: 'Title', text: 'Hi' }, section.id)
  })

  it('getNode finds a node', () => {
    expect(B.getNode(B.getPage(ctx.project), heading.id)?.tag).toBe('h2')
  })

  it('getNode returns undefined for missing id', () => {
    expect(B.getNode(B.getPage(ctx.project), 'nope')).toBeUndefined()
  })

  it('getChildren returns child nodes', () => {
    const children = B.getChildren(B.getPage(ctx.project), section.id)
    expect(children).toHaveLength(1)
    expect(children[0].id).toBe(heading.id)
  })

  it('getChildren returns empty for leaf', () => {
    expect(B.getChildren(B.getPage(ctx.project), heading.id)).toEqual([])
  })

  it('getPath returns root-to-node chain', () => {
    const path = B.getPath(B.getPage(ctx.project), heading.id)
    expect(path).toEqual([root, section.id, heading.id])
  })

  it('isAncestor detects direct parent', () => {
    expect(B.isAncestor(B.getPage(ctx.project), section.id, heading.id)).toBe(true)
  })

  it('isAncestor detects grandparent', () => {
    const btn = B.addNode(ctx, { tag: 'button' }, heading.id)
    expect(B.isAncestor(B.getPage(ctx.project), section.id, btn.id)).toBe(true)
  })

  it('isAncestor returns false for unrelated nodes', () => {
    const other = B.addNode(ctx, { tag: 'div' }, root)
    expect(B.isAncestor(B.getPage(ctx.project), other.id, heading.id)).toBe(false)
  })

  it('isAncestor returns false for self', () => {
    expect(B.isAncestor(B.getPage(ctx.project), heading.id, heading.id)).toBe(false)
  })
})

describe('addNode', () => {
  let ctx: Ctx
  let root: string

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
  })

  it('adds a node to root children', () => {
    const n = B.addNode(ctx, { tag: 'section' }, root)
    const page = B.getPage(ctx.project)
    expect(page.nodes[root].children).toContain(n.id)
    expect(page.nodes[n.id].parentId).toBe(root)
  })

  it('inserts at a specific index', () => {
    const a = B.addNode(ctx, { tag: 'div' }, root)
    const b = B.addNode(ctx, { tag: 'div' }, root)
    const c = B.addNode(ctx, { tag: 'div' }, root, 1)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([a.id, c.id, b.id])
  })

  it('throws on missing parent', () => {
    expect(() => B.addNode(ctx, { tag: 'div' }, 'ghost')).toThrow()
  })

  it('records an add operation in history', () => {
    B.addNode(ctx, { tag: 'div' }, root)
    expect(ctx.history.past).toHaveLength(1)
    expect(ctx.history.past[0][0].kind).toBe('add')
    expect(ctx.history.future).toEqual([])
  })
})

describe('removeNode', () => {
  let ctx: Ctx
  let root: string
  let section: Node
  let heading: Node
  let btn: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
    section = B.addNode(ctx, { tag: 'section' }, root)
    heading = B.addNode(ctx, { tag: 'h2' }, section.id)
    btn = B.addNode(ctx, { tag: 'button' }, section.id)
  })

  it('removes a leaf node', () => {
    B.removeNode(ctx, btn.id)
    const page = B.getPage(ctx.project)
    expect(page.nodes[btn.id]).toBeUndefined()
    expect(page.nodes[section.id].children).not.toContain(btn.id)
  })

  it('removes a subtree', () => {
    B.removeNode(ctx, section.id)
    const page = B.getPage(ctx.project)
    expect(page.nodes[section.id]).toBeUndefined()
    expect(page.nodes[heading.id]).toBeUndefined()
    expect(page.nodes[btn.id]).toBeUndefined()
  })

  it('cannot remove the root', () => {
    const countBefore = Object.keys(B.getPage(ctx.project).nodes).length
    B.removeNode(ctx, root)
    expect(Object.keys(B.getPage(ctx.project).nodes)).toHaveLength(countBefore)
  })

  it('undo restores the full subtree', () => {
    B.removeNode(ctx, section.id)
    B.undo(ctx)
    const page = B.getPage(ctx.project)
    expect(page.nodes[section.id]).toBeDefined()
    expect(page.nodes[heading.id]).toBeDefined()
    expect(page.nodes[btn.id]).toBeDefined()
    expect(page.nodes[section.id].children).toContain(heading.id)
  })
})

describe('moveNode', () => {
  let ctx: Ctx
  let root: string
  let a: Node
  let b: Node
  let wrapper: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
    a = B.addNode(ctx, { tag: 'div', label: 'A' }, root)
    b = B.addNode(ctx, { tag: 'div', label: 'B' }, root)
    wrapper = B.addNode(ctx, { tag: 'div', label: 'Wrapper' }, root)
  })

  it('moves a node to a new parent', () => {
    B.moveNode(ctx, a.id, wrapper.id, 0)
    const page = B.getPage(ctx.project)
    expect(page.nodes[a.id].parentId).toBe(wrapper.id)
    expect(page.nodes[wrapper.id].children).toContain(a.id)
    expect(page.nodes[root].children).not.toContain(a.id)
  })

  it('respects the target index', () => {
    B.moveNode(ctx, a.id, wrapper.id, 0)
    B.moveNode(ctx, b.id, wrapper.id, 1)
    expect(B.getPage(ctx.project).nodes[wrapper.id].children).toEqual([a.id, b.id])
  })

  it('clamps index to children length', () => {
    B.moveNode(ctx, a.id, wrapper.id, 99)
    expect(B.getPage(ctx.project).nodes[wrapper.id].children).toContain(a.id)
  })

  it('prevents cycles', () => {
    B.moveNode(ctx, a.id, wrapper.id, 0)
    expect(B.getPage(ctx.project).nodes[a.id].parentId).toBe(wrapper.id)
    const histLen = ctx.history.past.length
    B.moveNode(ctx, wrapper.id, a.id, 0)
    expect(B.getPage(ctx.project).nodes[wrapper.id].parentId).toBe(root)
    expect(ctx.history.past.length).toBe(histLen)
  })

  it('no-op when moving to same parent at same index', () => {
    const histLen = ctx.history.past.length
    B.moveNode(ctx, a.id, root, 0)
    expect(B.getPage(ctx.project).nodes[root].children[0]).toBe(a.id)
    expect(ctx.history.past.length).toBe(histLen)
  })

  it('undo restores original parent and index', () => {
    const origChildren = [...B.getPage(ctx.project).nodes[root].children]
    B.moveNode(ctx, a.id, wrapper.id, 0)
    B.undo(ctx)
    const page = B.getPage(ctx.project)
    expect(page.nodes[a.id].parentId).toBe(root)
    expect(page.nodes[root].children).toEqual(origChildren)
  })
})

describe('style, props, text mutations', () => {
  let ctx: Ctx
  let root: string
  let node: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
    node = B.addNode(ctx, { tag: 'h2', text: 'Hello', styles: { fontSize: '20px' } }, root)
  })

  it('setStyles merges new values', () => {
    B.setStyles(ctx, node.id, { color: '#000' })
    expect(B.getPage(ctx.project).nodes[node.id].styles).toMatchObject({
      fontSize: '20px',
      color: '#000',
    })
  })

  it('setStyles overwrites existing keys', () => {
    B.setStyles(ctx, node.id, { fontSize: '32px' })
    expect(B.getPage(ctx.project).nodes[node.id].styles.fontSize).toBe('32px')
  })

  it('setStyles no-op when values are identical', () => {
    const histLen = ctx.history.past.length
    B.setStyles(ctx, node.id, { fontSize: '20px' })
    expect(ctx.history.past.length).toBe(histLen)
  })

  it('setProps merges new values', () => {
    B.setProps(ctx, node.id, { id: 'hero-title' })
    expect(B.getPage(ctx.project).nodes[node.id].props).toMatchObject({ id: 'hero-title' })
  })

  it('setText updates text content', () => {
    B.setText(ctx, node.id, 'World')
    expect(B.getPage(ctx.project).nodes[node.id].text).toBe('World')
  })

  it('setText no-op when value is identical', () => {
    const histLen = ctx.history.past.length
    B.setText(ctx, node.id, 'Hello')
    expect(ctx.history.past.length).toBe(histLen)
  })

  it('undo restores previous styles', () => {
    B.setStyles(ctx, node.id, { color: '#f00' })
    B.undo(ctx)
    expect(B.getPage(ctx.project).nodes[node.id].styles.color).toBeUndefined()
  })

  it('undo restores previous text', () => {
    B.setText(ctx, node.id, 'Changed')
    B.undo(ctx)
    expect(B.getPage(ctx.project).nodes[node.id].text).toBe('Hello')
  })
})

describe('setBounds', () => {
  let ctx: Ctx
  let root: string
  let node: Node

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
    node = B.addNode(ctx, { tag: 'div', styles: { width: '100px', height: '50px' } }, root)
  })

  it('sets width and height in px', () => {
    B.setBounds(ctx, node.id, { x: 0, y: 0, w: 200, h: 80 })
    const s = B.getPage(ctx.project).nodes[node.id].styles
    expect(s.width).toBe('200px')
    expect(s.height).toBe('80px')
  })

  it('sets left and top for non-img tags', () => {
    B.setBounds(ctx, node.id, { x: 10, y: 20, w: 100, h: 50 })
    const s = B.getPage(ctx.project).nodes[node.id].styles
    expect(s.left).toBe('10px')
    expect(s.top).toBe('20px')
  })

  it('does NOT set left/top for img tags', () => {
    const img = B.addNode(ctx, { tag: 'img', styles: { width: '100px', height: '50px' } }, root)
    B.setBounds(ctx, img.id, { x: 10, y: 20, w: 200, h: 100 })
    const s = B.getPage(ctx.project).nodes[img.id].styles
    expect(s.left).toBeUndefined()
    expect(s.top).toBeUndefined()
    expect(s.width).toBe('200px')
    expect(s.height).toBe('100px')
  })

  it('no-op when bounds are identical', () => {
    const histLen = ctx.history.past.length
    B.setBounds(ctx, node.id, { x: 0, y: 0, w: 100, h: 50 })
    expect(ctx.history.past.length).toBe(histLen)
  })

  it('undo restores previous bounds', () => {
    B.setBounds(ctx, node.id, { x: 5, y: 5, w: 300, h: 200 })
    B.undo(ctx)
    const s = B.getPage(ctx.project).nodes[node.id].styles
    expect(s.width).toBe('100px')
    expect(s.height).toBe('50px')
  })
})

describe('history', () => {
  let ctx: Ctx
  let root: string

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
  })

  it('canUndo / canRedo reflect stack state', () => {
    expect(B.canUndo(ctx)).toBe(false)
    expect(B.canRedo(ctx)).toBe(false)
    B.addNode(ctx, { tag: 'div' }, root)
    expect(B.canUndo(ctx)).toBe(true)
    expect(B.canRedo(ctx)).toBe(false)
    B.undo(ctx)
    expect(B.canUndo(ctx)).toBe(false)
    expect(B.canRedo(ctx)).toBe(true)
    B.redo(ctx)
    expect(B.canUndo(ctx)).toBe(true)
    expect(B.canRedo(ctx)).toBe(false)
  })

  it('undo on empty history is a no-op', () => {
    B.undo(ctx)
    expect(B.canUndo(ctx)).toBe(false)
  })

  it('redo on empty future is a no-op', () => {
    B.redo(ctx)
    expect(B.canRedo(ctx)).toBe(false)
  })

  it('new operation clears the redo stack', () => {
    B.addNode(ctx, { tag: 'div' }, root)
    B.undo(ctx)
    expect(B.canRedo(ctx)).toBe(true)
    B.addNode(ctx, { tag: 'span' }, root)
    expect(B.canRedo(ctx)).toBe(false)
  })

  it('multi-step undo/redo', () => {
    const a = B.addNode(ctx, { tag: 'div' }, root)
    const b = B.addNode(ctx, { tag: 'span' }, root)
    const c = B.addNode(ctx, { tag: 'p' }, root)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([a.id, b.id, c.id])

    B.undo(ctx)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([a.id, b.id])
    B.undo(ctx)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([a.id])
    B.undo(ctx)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([])

    B.redo(ctx)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([a.id])
    B.redo(ctx)
    B.redo(ctx)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([a.id, b.id, c.id])
  })
})

describe('commit', () => {
  let ctx: Ctx
  let root: string

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
  })

  it('batches multiple ops into one undo step', () => {
    const a = createNode({ tag: 'div' })
    const b = createNode({ tag: 'span' })
    const page = B.getPage(ctx.project)
    const op1 = { kind: 'add' as const, node: a, parentId: root, at: 0 }
    const op2 = { kind: 'add' as const, node: b, parentId: root, at: 1 }
    B.commit(ctx, [op1, op2])

    expect(page.nodes[root].children).toEqual([a.id, b.id])
    expect(ctx.history.past).toHaveLength(1)
    expect(ctx.history.past[0]).toHaveLength(2)

    B.undo(ctx)
    expect(B.getPage(ctx.project).nodes[root].children).toEqual([])
  })

  it('empty commit is a no-op', () => {
    B.commit(ctx, [])
    expect(ctx.history.past).toEqual([])
  })
})

describe('edge cases', () => {
  let ctx: Ctx
  let root: string

  beforeEach(() => {
    ctx = freshCtx()
    root = rootId(ctx)
  })

  it('deeply nested tree serializes correctly', () => {
    let parent = root
    for (let i = 0; i < 10; i++) {
      const n = B.addNode(ctx, { tag: 'div' }, parent)
      parent = n.id
    }
    const page = B.getPage(ctx.project)
    expect(Object.keys(page.nodes)).toHaveLength(11)
    expect(B.getPath(page, parent)).toHaveLength(11)
  })

  it('operations on missing nodes are safe no-ops', () => {
    B.removeNode(ctx, 'ghost')
    B.moveNode(ctx, 'ghost', root, 0)
    B.setStyles(ctx, 'ghost', { color: '#000' })
    B.setText(ctx, 'ghost', 'x')
    B.setBounds(ctx, 'ghost', { x: 0, y: 0, w: 10, h: 10 })
    expect(ctx.history.past).toEqual([])
  })

  it('node ids are unique', () => {
    const ids = new Set<string>()
    for (let i = 0; i < 100; i++) {
      const n = B.addNode(ctx, { tag: 'div' }, root)
      expect(ids.has(n.id)).toBe(false)
      ids.add(n.id)
    }
  })
})
