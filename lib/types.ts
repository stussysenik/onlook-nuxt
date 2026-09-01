// ── Core domain types ──────────────────────────────────────────────────────
// Everything in the builder is a plain serializable object. No class instances
// live in the tree — that's what makes undo/redo, export, and persistence trivial.

export type Breakpoint = 'desktop' | 'tablet' | 'mobile'

export interface Vec2 {
  x: number
  y: number
}

export interface Bounds {
  x: number
  y: number
  w: number
  h: number
}

/**
 * A single element on the canvas. Flat, data-only.
 * `tag` is the HTML element to render. `styles` map to inline CSS.
 * Children are stored as ids so the tree is a single source of truth.
 */
export interface Node {
  id: string
  tag: string
  label: string
  text?: string
  props: Record<string, string>
  styles: Record<string, string>
  children: string[]
  parentId: string | null
  locked: boolean
  hidden: boolean
}

export interface Page {
  id: string
  name: string
  nodes: Record<string, Node>
  rootId: string
}

export interface Project {
  id: string
  name: string
  pages: Record<string, Page>
  activePageId: string
}

// ── Operations the builder can perform (used by history) ──────────────────
// `at` = insertion/removal index within the parent's children array.
// `remove` carries the full removed subtree (`removed[]`) so undo can restore
// descendants' node data, not just the root's id.
export type Operation =
  | { kind: 'add'; node: Node; parentId: string; at: number }
  | { kind: 'remove'; node: Node; parentId: string; at: number; removed: Node[] }
  | { kind: 'move'; id: string; fromParent: string; fromIndex: number; toParent: string; toIndex: number }
  | { kind: 'resize'; id: string; before: Bounds; after: Bounds }
  | { kind: 'style'; id: string; before: Record<string, string>; after: Record<string, string> }
  | { kind: 'props'; id: string; before: Record<string, string>; after: Record<string, string> }
  | { kind: 'text'; id: string; before: string | undefined; after: string | undefined }
