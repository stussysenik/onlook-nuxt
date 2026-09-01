// ── Headless engine smoke test ──────────────────────────────────────────────
// Exercises the framework-agnostic builder core: tree ops, history, export.
// Run with: npx tsx scripts/smoke.ts  (or node --import tsx)
import {
  createProject, createHistory, type Ctx,
  addNode, removeNode, moveNode, setStyles, setText, setBounds,
  undo, redo, canUndo, canRedo, getNode, getChildren, getPage, isAncestor,
} from '../lib/builder'
import { exportHtml, exportVue } from '../lib/export'

let pass = 0, fail = 0
function ok(name: string, cond: boolean) {
  if (cond) { pass++; console.log(`  ✓ ${name}`) }
  else { fail++; console.log(`  ✗ FAIL: ${name}`) }
}

const ctx: Ctx = { project: createProject('Test'), history: createHistory() }
const root = getPage(ctx.project).rootId
const P = () => getPage(ctx.project) // current page shorthand

console.log('\n── 1. Add elements ──')
const section = addNode(ctx, { tag: 'section', label: 'Hero', styles: { padding: '32px' } }, root)
const heading = addNode(ctx, { tag: 'h2', label: 'Title', text: 'Hello', styles: { fontSize: '28px' } }, section.id)
const btn = addNode(ctx, { tag: 'button', label: 'CTA', text: 'Click', styles: { color: '#fff' } }, section.id)
ok('section added to root', getPage(ctx.project).nodes[root]?.children.includes(section.id) ?? false)
ok('heading is section child', getNode(P(), heading.id)?.parentId === section.id)
ok('3 nodes total', Object.keys(getPage(ctx.project).nodes).length === 4) // root + 3

console.log('\n── 2. Style + text edits ──')
setStyles(ctx, heading.id, { fontSize: '32px', color: '#000' })
ok('style applied', getNode(P(), heading.id)?.styles.fontSize === '32px')
setText(ctx, btn.id, 'Get Started')
ok('text applied', getNode(P(), btn.id)?.text === 'Get Started')

console.log('\n── 3. Move (reparent) ──')
const wrapper = addNode(ctx, { tag: 'div', label: 'Wrapper', styles: {} }, root)
moveNode(ctx, heading.id, wrapper.id, 0)
ok('heading moved to wrapper', getNode(P(), heading.id)?.parentId === wrapper.id)
ok('section no longer has heading', !getChildren(P(), section.id).some(c => c.id === heading.id))

console.log('\n── 4. Cycle prevention ──')
moveNode(ctx, wrapper.id, heading.id, 0) // try to move wrapper under its own descendant
ok('cycle blocked (wrapper still under root)', getNode(P(), wrapper.id)?.parentId === root)

console.log('\n── 5. History: undo/redo ──')
ok('canUndo true', canUndo(ctx))
undo(ctx) // undo the failed move attempt (no-op) — actually undo the reparent
ok('after undo, heading back in section', getNode(P(), heading.id)?.parentId === section.id)
ok('canRedo true', canRedo(ctx))
redo(ctx)
ok('after redo, heading back in wrapper', getNode(P(), heading.id)?.parentId === wrapper.id)

console.log('\n── 6. Remove restores subtree ──')
const subtreeCount = Object.keys(getPage(ctx.project).nodes).length
removeNode(ctx, section.id)
ok('section removed', !getNode(P(), section.id))
ok('descendants removed', !getNode(P(), btn.id))
ok('node count dropped', Object.keys(getPage(ctx.project).nodes).length < subtreeCount)
undo(ctx)
ok('undo restores section', !!getNode(P(), section.id))
ok('undo restores btn descendant', getNode(P(), btn.id)?.text === 'Get Started')

console.log('\n── 7. isAncestor ──')
ok('wrapper ancestor of heading', isAncestor(P(), wrapper.id, heading.id))
ok('heading not ancestor of wrapper', !isAncestor(P(), heading.id, wrapper.id))

console.log('\n── 8. Export HTML ──')
const html = exportHtml(getPage(ctx.project))
ok('html has doctype', html.includes('<!doctype html>'))
ok('html has <section>', html.includes('<section'))
ok('html has <h2>', html.includes('<h2'))
ok('html has button text', html.includes('Get Started'))
ok('html has styles', html.includes('font-size'))
ok('html has <style> reset', html.includes('box-sizing'))

console.log('\n── 9. Export Vue ──')
const vue = exportVue(getPage(ctx.project))
ok('vue has <template>', vue.includes('<template>'))
ok('vue has <script setup>', vue.includes('<script setup'))
ok('vue has scoped style', vue.includes('<style scoped>'))
ok('vue has section', vue.includes('<section'))

console.log('\n── 10. Bounds / resize ──')
setBounds(ctx, btn.id, { x: 10, y: 20, w: 120, h: 40 })
const btnNode = getNode(P(), btn.id)!
ok('resize sets width', btnNode.styles.width === '120px')
ok('resize sets height', btnNode.styles.height === '40px')
ok('resize sets left', btnNode.styles.left === '10px')

console.log(`\n──────────────────────────────`)
console.log(`  ${pass} passed, ${fail} failed`)
console.log(`──────────────────────────────\n`)
;(globalThis as { process?: { exit(code: number): void } }).process?.exit(fail > 0 ? 1 : 0)
