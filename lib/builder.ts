// ── Builder state container ─────────────────────────────────────────────────
// A plain singleton over a reactive-ish structure. Kept framework-agnostic so
// the same module could run headless (tests, export, scripts).
//
// All mutations funnel through `apply(op)` so the history stack records every
// change uniformly. Nothing edits the tree by hand.

import type { Node, Page, Project, Operation, Bounds } from './types'

let _id = 0
export function uid(prefix = 'n'): string {
  return `${prefix}_${Date.now().toString(36)}_${(_id++).toString(36)}`
}

// ── History ─────────────────────────────────────────────────────────────────
export interface History {
  past: Operation[][]
  future: Operation[][]
}

export function createHistory(): History {
  return { past: [], future: [] }
}

// ── Project factory ─────────────────────────────────────────────────────────
export function createNode(over: Partial<Node> & { tag: string }): Node {
  return {
    id: over.id ?? uid(),
    tag: over.tag,
    label: over.label ?? over.tag,
    text: over.text,
    props: over.props ?? {},
    styles: over.styles ?? {},
    children: over.children ?? [],
    parentId: over.parentId ?? null,
    locked: over.locked ?? false,
    hidden: over.hidden ?? false,
  }
}

export function createPage(name = 'Page'): Page {
  const root = createNode({
    tag: 'main',
    label: 'Canvas Root',
    styles: {
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      minHeight: '100%',
      gap: '0px',
    },
  })
  return {
    id: uid('page'),
    name,
    nodes: { [root.id]: root },
    rootId: root.id,
  }
}

export function createProject(name = 'Untitled Project'): Project {
  const page = createPage('Home')
  return {
    id: uid('proj'),
    name,
    pages: { [page.id]: page },
    activePageId: page.id,
  }
}

// ── Tree queries ────────────────────────────────────────────────────────────
export function getPage(p: Project): Page {
  return p.pages[p.activePageId]!
}

export function getNode(page: Page, id: string): Node | undefined {
  return page.nodes[id]
}

export function getChildren(page: Page, id: string): Node[] {
  const n = page.nodes[id]
  if (!n) return []
  return n.children.map((c) => page.nodes[c]).filter((x): x is Node => !!x)
}

export function getPath(page: Page, id: string): string[] {
  const path: string[] = []
  let cur = page.nodes[id]
  while (cur) {
    path.unshift(cur.id)
    cur = cur.parentId ? page.nodes[cur.parentId] : undefined
  }
  return path
}

export function isAncestor(page: Page, ancestorId: string, nodeId: string): boolean {
  let cur = page.nodes[nodeId]
  while (cur) {
    if (cur.parentId === ancestorId) return true
    cur = cur.parentId ? page.nodes[cur.parentId] : undefined
  }
  return false
}

// ── Mutations (produce operations) ─────────────────────────────────────────
export interface Ctx {
  project: Project
  history: History
}

export function addNode(
  ctx: Ctx,
  def: { tag: string; label?: string; text?: string; styles?: Record<string, string>; props?: Record<string, string> },
  parentId: string,
  index?: number,
): Node {
  const page = getPage(ctx.project)
  const parent = page.nodes[parentId]
  if (!parent) throw new Error(`addNode: parent ${parentId} not found`)

  const node = createNode({
    tag: def.tag,
    label: def.label ?? def.tag,
    text: def.text,
    styles: { ...def.styles },
    props: { ...def.props },
    parentId,
  })

  const at = index ?? parent.children.length
  const op: Operation = { kind: 'add', node, parentId, at }
  apply(ctx, op)
  return node
}

export function removeNode(ctx: Ctx, id: string): void {
  const page = getPage(ctx.project)
  const node = page.nodes[id]
  if (!node || !node.parentId) return // can't remove root
  const parent = page.nodes[node.parentId]
  if (!parent) return
  const index = parent.children.indexOf(id)
  // Snapshot the full subtree so undo can restore every descendant's data.
  const removed = collectSubtree(page, id).map((rid) => page.nodes[rid]).filter((x): x is Node => !!x)
  const op: Operation = { kind: 'remove', node, parentId: node.parentId, at: index, removed }
  apply(ctx, op)
}

export function moveNode(ctx: Ctx, id: string, toParentId: string, toIndex: number): void {
  const page = getPage(ctx.project)
  const node = page.nodes[id]
  if (!node || node.parentId === null) return
  if (isAncestor(page, id, toParentId)) return // no cycles
  const fromParent = page.nodes[node.parentId]
  if (!fromParent) return
  const fromIndex = fromParent.children.indexOf(id)
  if (fromParent.id === toParentId && fromIndex === toIndex) return
  const op: Operation = {
    kind: 'move',
    id,
    fromParent: fromParent.id,
    fromIndex,
    toParent: toParentId,
    toIndex,
  }
  apply(ctx, op)
}

export function setStyles(ctx: Ctx, id: string, styles: Record<string, string>): void {
  const page = getPage(ctx.project)
  const node = page.nodes[id]
  if (!node) return
  const before = { ...node.styles }
  const after = { ...node.styles, ...styles }
  if (shallowEqual(before, after)) return
  apply(ctx, { kind: 'style', id, before, after })
}

export function setProps(ctx: Ctx, id: string, props: Record<string, string>): void {
  const page = getPage(ctx.project)
  const node = page.nodes[id]
  if (!node) return
  const before = { ...node.props }
  const after = { ...node.props, ...props }
  if (shallowEqual(before, after)) return
  apply(ctx, { kind: 'props', id, before, after })
}

export function setText(ctx: Ctx, id: string, text: string): void {
  const page = getPage(ctx.project)
  const node = page.nodes[id]
  if (!node || node.text === text) return
  apply(ctx, { kind: 'text', id, before: node.text, after: text })
}

export function setBounds(ctx: Ctx, id: string, after: Bounds): void {
  const page = getPage(ctx.project)
  const node = page.nodes[id]
  if (!node) return
  const s = node.styles
  const before: Bounds = {
    x: numVal(s.left),
    y: numVal(s.top),
    w: numVal(s.width),
    h: numVal(s.height),
  }
  // Round to whole pixels — sub-pixel values cause visual drift
  const rounded: Bounds = {
    x: Math.round(after.x),
    y: Math.round(after.y),
    w: Math.round(after.w),
    h: Math.round(after.h),
  }
  if (before.x === rounded.x && before.y === rounded.y && before.w === rounded.w && before.h === rounded.h) return
  apply(ctx, {
    kind: 'resize',
    id,
    before,
    after: rounded,
  })
}

// ── Operation application (the only place the tree is mutated) ──────────────
export function apply(ctx: Ctx, op: Operation): void {
  const page = getPage(ctx.project)
  mutate(page, op)
  pushHistory(ctx.history, op)
}

function mutate(page: Page, op: Operation): void {
  switch (op.kind) {
    case 'add': {
      page.nodes[op.node.id] = op.node
      const parent = page.nodes[op.parentId]
      if (parent) parent.children.splice(op.at, 0, op.node.id)
      break
    }
    case 'remove': {
      const nodeId = op.node.id
      const parent = page.nodes[op.parentId]
      if (parent) parent.children = parent.children.filter((c) => c !== nodeId)
      for (const n of op.removed) delete page.nodes[n.id]
      break
    }
    case 'move': {
      const from = page.nodes[op.fromParent]
      const to = page.nodes[op.toParent]
      if (!from || !to) break
      from.children.splice(op.fromIndex, 1)
      const idx = Math.min(op.toIndex, to.children.length)
      to.children.splice(idx, 0, op.id)
      const node = page.nodes[op.id]
      if (node) node.parentId = op.toParent
      break
    }
    case 'style': {
      const node = page.nodes[op.id]
      if (node) node.styles = { ...op.after }
      break
    }
    case 'props': {
      const node = page.nodes[op.id]
      if (node) node.props = { ...op.after }
      break
    }
    case 'text': {
      const node = page.nodes[op.id]
      if (node) node.text = op.after
      break
    }
    case 'resize': {
      const node = page.nodes[op.id]
      if (!node) break
      const s = node.styles
      if (node.tag !== 'img') {
        s.left = `${op.after.x}px`
        s.top = `${op.after.y}px`
      }
      s.width = `${op.after.w}px`
      s.height = `${op.after.h}px`
      break
    }
  }
}

function unmutate(page: Page, op: Operation): void {
  switch (op.kind) {
    case 'add': {
      // Undo an add: remove the node (and any children it acquired).
      const parent = page.nodes[op.parentId]
      if (parent) parent.children = parent.children.filter((c) => c !== op.node.id)
      delete page.nodes[op.node.id]
      break
    }
    case 'remove': {
      // Undo a remove: restore the full subtree.
      for (const n of op.removed) page.nodes[n.id] = n
      const parent = page.nodes[op.parentId]
      if (parent) parent.children.splice(op.at, 0, op.node.id)
      break
    }
    case 'move': {
      const to = page.nodes[op.toParent]
      const from = page.nodes[op.fromParent]
      if (to) to.children = to.children.filter((c) => c !== op.id)
      if (from) from.children.splice(op.fromIndex, 0, op.id)
      const node = page.nodes[op.id]
      if (node) node.parentId = op.fromParent
      break
    }
    case 'style': {
      const node = page.nodes[op.id]
      if (node) node.styles = { ...op.before }
      break
    }
    case 'props': {
      const node = page.nodes[op.id]
      if (node) node.props = { ...op.before }
      break
    }
    case 'text': {
      const node = page.nodes[op.id]
      if (node) node.text = op.before
      break
    }
    case 'resize': {
      const node = page.nodes[op.id]
      if (!node) break
      const s = node.styles
      if (node.tag !== 'img') {
        if (op.before.x === 0 && op.before.y === 0 && !node.styles.position) {
          delete s.left
          delete s.top
        } else {
          s.left = `${op.before.x}px`
          s.top = `${op.before.y}px`
        }
      }
      s.width = `${op.before.w}px`
      s.height = `${op.before.h}px`
      break
    }
  }
}

function collectSubtree(page: Page, id: string): string[] {
  const out: string[] = []
  const stack = [id]
  while (stack.length) {
    const cur = stack.pop()!
    out.push(cur)
    const node = page.nodes[cur]
    if (node) stack.push(...node.children)
  }
  return out
}

// ── History control ─────────────────────────────────────────────────────────
function pushHistory(h: History, op: Operation): void {
  h.past.push([op])
  h.future = []
}

/** Batch a group of ops into a single undo step. */
export function commit(ctx: Ctx, ops: Operation[]): void {
  if (ops.length === 0) return
  for (const op of ops) mutate(getPage(ctx.project), op)
  ctx.history.past.push(ops)
  ctx.history.future = []
}

export function undo(ctx: Ctx): void {
  const batch = ctx.history.past.pop()
  if (!batch) return
  const page = getPage(ctx.project)
  for (let i = batch.length - 1; i >= 0; i--) unmutate(page, batch[i]!)
  ctx.history.future.push(batch)
}

export function redo(ctx: Ctx): void {
  const batch = ctx.history.future.pop()
  if (!batch) return
  const page = getPage(ctx.project)
  for (const op of batch) mutate(page, op)
  ctx.history.past.push(batch)
}

export function canUndo(ctx: Ctx): boolean {
  return ctx.history.past.length > 0
}

export function canRedo(ctx: Ctx): boolean {
  return ctx.history.future.length > 0
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function numVal(s: string | undefined): number {
  if (!s) return 0
  const n = parseFloat(s)
  return Number.isFinite(n) ? n : 0
}

function shallowEqual(a: Record<string, any>, b: Record<string, any>): boolean {
  const ak = Object.keys(a)
  const bk = Object.keys(b)
  if (ak.length !== bk.length) return false
  for (const k of ak) if (a[k] !== b[k]) return false
  return true
}
