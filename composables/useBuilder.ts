// ── Vue-facing builder composable ───────────────────────────────────────────
// Wraps the framework-agnostic lib in a Nuxt reactive singleton. Components
// import this and get live-updating state + intent methods.

import { reactive, computed, readonly } from 'vue'
import type { Project, Node, Bounds } from '~/lib/types'
import {
  createProject,
  createHistory,
  type Ctx,
  type History,
  getPage,
  getNode,
  getChildren,
  getPath,
  addNode,
  removeNode,
  moveNode,
  setStyles,
  setProps,
  setText,
  setBounds,
  apply,
  undo as libUndo,
  redo as libRedo,
  canUndo as libCanUndo,
  canRedo as libCanRedo,
} from '~/lib/builder'
import { ELEMENT_BY_TYPE } from '~/lib/elements'

// ── Singleton state ─────────────────────────────────────────────────────────
const project = reactive<Project>(createProject())
const history: History = createHistory()
const ctx: Ctx = { project, history }

const selection = reactive<{ ids: string[] }>({ ids: [] })
const hover = reactive<{ id: string | null }>({ id: null })
const canvas = reactive<{ zoom: number; panX: number; panY: number; breakpoint: 'desktop' | 'tablet' | 'mobile' }>({
  zoom: 1,
  panX: 0,
  panY: 0,
  breakpoint: 'desktop',
})

// ── Derived ─────────────────────────────────────────────────────────────────
const page = computed(() => getPage(project))
const selectedId = computed(() => selection.ids[0] ?? null)
const selectedNode = computed(() => {
  const id = selectedId.value
  return id ? page.value.nodes[id] ?? null : null
})

// ── Selection intents ───────────────────────────────────────────────────────
function select(id: string | null, additive = false): void {
  if (id === null) {
    selection.ids = []
    return
  }
  if (additive) {
    const i = selection.ids.indexOf(id)
    if (i >= 0) selection.ids.splice(i, 1)
    else selection.ids.push(id)
  } else {
    selection.ids = [id]
  }
}

function clearSelection(): void {
  selection.ids = []
}

function hoverId(id: string | null): void {
  hover.id = id
}

// ── Element creation ────────────────────────────────────────────────────────
function addElement(type: string, parentId?: string): Node | null {
  const def = ELEMENT_BY_TYPE[type]
  if (!def) return null
  const parent = parentId ?? page.value.rootId
  const node = addNode(
    ctx,
    {
      tag: def.tag,
      label: def.label,
      text: def.defaultText,
      styles: { ...def.defaultStyles },
      props: { ...def.defaultProps },
    },
    parent,
  )
  select(node.id)
  return node
}

function duplicateNode(id: string): Node | null {
  const node = page.value.nodes[id]
  if (!node || !node.parentId) return null
  const parent = page.value.nodes[node.parentId]
  if (!parent) return null
  const index = parent.children.indexOf(id) + 1
  const clone: Partial<Node> & { tag: string } = {
    tag: node.tag,
    label: node.label,
    text: node.text,
    styles: { ...node.styles },
    props: { ...node.props },
  }
  const n = addNode(ctx, clone as any, node.parentId, index)
  select(n.id)
  return n
}

// ── Style / prop / text intents ─────────────────────────────────────────────
function updateStyle(id: string, key: string, value: string): void {
  setStyles(ctx, id, { [key]: value })
}

function removeStyle(id: string, key: string): void {
  const node = page.value.nodes[id]
  if (!node || !(key in node.styles)) return
  const before = { ...node.styles }
  const after = { ...before }
  delete after[key]
  apply(ctx, { kind: 'style', id, before, after })
}

function updateProp(id: string, key: string, value: string): void {
  setProps(ctx, id, { [key]: value })
}

function updateText(id: string, text: string): void {
  setText(ctx, id, text)
}

function resize(id: string, b: Bounds): void {
  setBounds(ctx, id, b)
}

// ── Tree intents ─────────────────────────────────────────────────────────────
function deleteNode(id: string): void {
  if (selection.ids.includes(id)) clearSelection()
  removeNode(ctx, id)
}

function move(id: string, toParentId: string, toIndex: number): void {
  moveNode(ctx, id, toParentId, toIndex)
}

// ── History intents ─────────────────────────────────────────────────────────
function undo(): void {
  libUndo(ctx)
  clearSelection()
}
function redo(): void {
  libRedo(ctx)
  clearSelection()
}
const canUndo = computed(() => libCanUndo(ctx))
const canRedo = computed(() => libCanRedo(ctx))

// ── Canvas view ─────────────────────────────────────────────────────────────
function zoomIn(): void {
  canvas.zoom = Math.min(3, +(canvas.zoom + 0.1).toFixed(2))
}
function zoomOut(): void {
  canvas.zoom = Math.max(0.25, +(canvas.zoom - 0.1).toFixed(2))
}
function zoomReset(): void {
  canvas.zoom = 1
  canvas.panX = 0
  canvas.panY = 0
}
function setBreakpoint(bp: 'desktop' | 'tablet' | 'mobile'): void {
  canvas.breakpoint = bp
}

// ── Public surface ──────────────────────────────────────────────────────────
export function useBuilder() {
  return {
    project: readonly(project),
    page,
    canvas,
    selection: readonly(selection),
    hover: readonly(hover),
    selectedId,
    selectedNode,
    // queries
    getNode: (id: string) => getNode(page.value, id),
    getChildren: (id: string) => getChildren(page.value, id),
    getPath: (id: string) => getPath(page.value, id),
    // intents
    select,
    clearSelection,
    hoverId,
    addElement,
    duplicateNode,
    deleteNode,
    move,
    updateStyle,
    removeStyle,
    updateProp,
    updateText,
    resize,
    undo,
    redo,
    canUndo,
    canRedo,
    zoomIn,
    zoomOut,
    zoomReset,
    setBreakpoint,
  }
}

export type Builder = ReturnType<typeof useBuilder>
