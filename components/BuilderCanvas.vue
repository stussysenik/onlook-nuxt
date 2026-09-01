<script setup lang="ts">
// ── Canvas ──────────────────────────────────────────────────────────────────
// The single interaction surface of the builder. Built on the daybrush stack:
//
//   moveable   — primary interaction: drag, resize, rotate handles on elements
//   selecto    — drag-to-select / area selection of multiple nodes
//   @scena/guides — snap-to-element alignment guides during drag/resize
//   @scena/ruler  — measurement rulers that scroll with the canvas
//
// Every gesture writes through the builder composable → history → undoable.
// Moveable operates on real DOM elements (data-node-id) and we sync its
// output back to node.styles on dragEnd/resizeEnd.

import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Moveable from 'moveable'
import Selecto from 'selecto'
import Guides from '@scena/guides'
import { useBuilder } from '~/composables/useBuilder'
import type { Node, Bounds } from '~/lib/types'
import {
  DotsSix,
  CornersOut,
  Rectangle,
} from '@phosphor-icons/vue'

const b = useBuilder()

// ── DOM refs ─────────────────────────────────────────────────────────────────
const viewport = ref<HTMLElement | null>(null)
const frame = ref<HTMLElement | null>(null)
const rulerH = ref<HTMLElement | null>(null)
const rulerV = ref<HTMLElement | null>(null)
const containerRef = ref<HTMLElement | null>(null)

// ── Daybrush instances ───────────────────────────────────────────────────────
let moveable: Moveable | null = null
let selecto: Selecto | null = null
let guidesH: Guides | null = null
let guidesV: Guides | null = null

// ── Drop state (palette DnD) ─────────────────────────────────────────────────
const dropIndicator = ref<{ y: number } | null>(null)

// ── Breakpoint widths ────────────────────────────────────────────────────────
const frameWidth = computed(() => {
  switch (b.canvas.breakpoint) {
    case 'mobile': return 390
    case 'tablet': return 768
    default: return null
  }
})

// ── Lifecycle ────────────────────────────────────────────────────────────────
onMounted(() => {
  initMoveable()
  initSelecto()
  initGuides()
})

onBeforeUnmount(() => {
  moveable?.destroy()
  selecto?.destroy()
  guidesH?.destroy()
  guidesV?.destroy()
})

// ── Moveable ─────────────────────────────────────────────────────────────────
function initMoveable() {
  if (!frame.value || !containerRef.value) return

  moveable = new Moveable(containerRef.value, {
    target: [],
    draggable: true,
    resizable: true,
    scalable: false,
    rotatable: true,
    origin: true,
    throttleDrag: 1,
    throttleResize: 1,
    rotateAroundControls: true,
    keepRatio: false,
    // Snapping
    snappable: true,
    snapDirections: { top: true, left: true, bottom: true, right: true, center: true, middle: true },
    elementSnapDirections: { top: true, left: true, bottom: true, right: true, center: true, middle: true },
    snapThreshold: 5,
    snapDigit: 0,
    // Bounds
    bounds: { left: 0, top: 0, right: 0, bottom: 0, position: 'css' },
    // Visual
    controlPadding: 0,
    // Use the frame as the bounding reference
    container: frame.value,
  })

  // ── Drag ─────────────────────────────────────────────────────────────────
  // Track starting position at dragStart so we apply deltas to a known base,
  // not to whatever stale left/top values the node may have accumulated.
  let dragStartX = 0
  let dragStartY = 0

  moveable.on('dragStart', (e) => {
    const id = e.target.dataset.nodeId
    if (id) {
      b.select(id)
      const node = b.getNode(id)
      if (node) {
        dragStartX = numVal(node.styles.left)
        dragStartY = numVal(node.styles.top)
      }
      updateGuides()
    }
  })

  moveable.on('drag', (e) => {
    e.target.style.transform = e.transform
  })

  moveable.on('dragEnd', (e) => {
    const id = e.target.dataset.nodeId
    if (!id) return
    // Use Moveable's deltaTranslate — no regex parsing of CSS transforms.
    // e.deltaTranslate is [dx, dy] relative to dragStart.
    const [dx, dy] = e.deltaTranslate
    const node = b.getNode(id)
    if (node) {
      const s = node.styles
      b.resize(id, {
        x: Math.round(dragStartX + dx),
        y: Math.round(dragStartY + dy),
        w: numVal(s.width),
        h: numVal(s.height),
      })
    }
    e.target.style.transform = ''
    syncMoveableTarget()
    clearGuides()
  })

  // ── Resize ───────────────────────────────────────────────────────────────
  let resizeStartX = 0
  let resizeStartY = 0

  moveable.on('resizeStart', (e) => {
    const id = e.target.dataset.nodeId
    if (id) {
      b.select(id)
      const node = b.getNode(id)
      if (node) {
        resizeStartX = numVal(node.styles.left)
        resizeStartY = numVal(node.styles.top)
      }
      updateGuides()
    }
  })

  moveable.on('resize', (e) => {
    e.target.style.width = `${e.width}px`
    e.target.style.height = `${e.height}px`
    e.target.style.transform = e.drag.transform
  })

  moveable.on('resizeEnd', (e) => {
    const id = e.target.dataset.nodeId
    if (!id) return
    const node = b.getNode(id)
    if (node) {
      const s = node.styles
      // e.delta is [dw, dh] — the change in width/height from resizeStart.
      // e.drag.deltaTranslate is [dx, dy] — the positional shift from the drag component of resize.
      const [dx, dy] = e.drag?.deltaTranslate ?? [0, 0]
      b.resize(id, {
        x: Math.round(resizeStartX + dx),
        y: Math.round(resizeStartY + dy),
        w: Math.round(numVal(s.width) + (e.delta?.[0] ?? 0)),
        h: Math.round(numVal(s.height) + (e.delta?.[1] ?? 0)),
      })
    }
    e.target.style.transform = ''
    e.target.style.width = ''
    e.target.style.height = ''
    syncMoveableTarget()
    clearGuides()
  })

  // ── Rotate ───────────────────────────────────────────────────────────────
  moveable.on('rotateStart', (e) => {
    const id = e.target.dataset.nodeId
    if (id) b.select(id)
  })

  moveable.on('rotate', (e) => {
    e.target.style.transform = e.transform
  })

  moveable.on('rotateEnd', (e) => {
    const id = e.target.dataset.nodeId
    if (!id) return
    // e.rotation is the final rotation angle in degrees — no regex needed.
    const deg = Math.round(e.rotation)
    b.updateStyle(id, 'transform', `rotate(${deg}deg)`)
    e.target.style.transform = ''
    syncMoveableTarget()
  })
}

// ── Selecto ──────────────────────────────────────────────────────────────────
function initSelecto() {
  if (!frame.value) return

  selecto = new Selecto({
    container: frame.value,
    selectableTargets: ['.cn'],
    selectByClick: true,
    selectFromInside: false,
    toggleContinueSelect: ['shift'],
    hitRate: 0,
    ratio: 0,
    dragContainer: window,
    preventDefault: true,
  })

  selecto.on('selectStart', () => {
    // Deselect first unless shift is held
    if (!window.event?.shiftKey) {
      b.clearSelection()
    }
  })

  selecto.on('selectEnd', (e) => {
    const ids = e.selected
      .map((el) => (el as HTMLElement).dataset.nodeId)
      .filter(Boolean) as string[]

    if (ids.length === 0) return

    if (!window.event?.shiftKey) {
      b.select(ids[0])
      for (let i = 1; i < ids.length; i++) {
        b.select(ids[i], true)
      }
    } else {
      // Toggle selection
      for (const id of ids) {
        b.select(id, true)
      }
    }

    // Update moveable to show multi-select
    syncMoveableTarget()
  })
}

// ── Guides ───────────────────────────────────────────────────────────────────
function initGuides() {
  if (!rulerH.value || !rulerV.value) return

  guidesH = new Guides(rulerH.value, {
    type: 'horizontal',
    style: { color: '#4f46e5' },
    backgroundColor: 'transparent',
    textColor: '#4f46e5',
    textOffset: [0, 4],
    fontSize: 10,
  })

  guidesV = new Guides(rulerV.value, {
    type: 'vertical',
    style: { color: '#4f46e5' },
    backgroundColor: 'transparent',
    textColor: '#4f46e5',
    textOffset: [4, 0],
    fontSize: 10,
  })
}

function updateGuides() {
  if (!frame.value) return
  // Get all element rects for snapping
  const elements = frame.value.querySelectorAll('.cn')
  const guides: Array<{ pos: number; isHorizontal: boolean }> = []
  elements.forEach((el) => {
    const rect = (el as HTMLElement).getBoundingClientRect()
    const frameRect = frame.value!.getBoundingClientRect()
    // Horizontal guides (top/bottom of each element)
    guides.push({ pos: rect.top - frameRect.top, isHorizontal: true })
    guides.push({ pos: rect.bottom - frameRect.top, isHorizontal: true })
    // Vertical guides (left/right of each element)
    guides.push({ pos: rect.left - frameRect.left, isHorizontal: false })
    guides.push({ pos: rect.right - frameRect.left, isHorizontal: false })
  })

  // Update moveable's element guides
  if (moveable) {
    const hPositions = guides.filter((g) => g.isHorizontal).map((g) => g.pos)
    const vPositions = guides.filter((g) => !g.isHorizontal).map((g) => g.pos)
    moveable.verticalGuidelines = vPositions
    moveable.horizontalGuidelines = hPositions
  }
}

function clearGuides() {
  if (moveable) {
    moveable.verticalGuidelines = []
    moveable.horizontalGuidelines = []
  }
}

// ── Sync moveable target to selection ────────────────────────────────────────
function syncMoveableTarget() {
  if (!moveable || !frame.value) return
  const ids = b.selection.ids
  if (ids.length === 0) {
    moveable.target = null
    return
  }
  const targets = ids
    .map((id) => frame.value!.querySelector(`[data-node-id="${id}"]`) as HTMLElement | null)
    .filter(Boolean) as HTMLElement[]
  moveable.target = targets.length === 1 ? targets[0] : targets
}

watch(
  () => [...b.selection.ids],
  () => nextTick(() => syncMoveableTarget()),
)

// ── Canvas interaction ────────────────────────────────────────────────────────
function onNodeClick(e: MouseEvent, id: string) {
  e.stopPropagation()
  b.select(id, e.metaKey || e.ctrlKey)
}

function onNodeHover(id: string | null) {
  b.hoverId(id)
}

function onCanvasClick() {
  b.clearSelection()
}

// ── Palette drag & drop ──────────────────────────────────────────────────────
function onDragOver(e: DragEvent) {
  e.preventDefault()
  if (!e.dataTransfer) return
  e.dataTransfer.dropEffect = 'copy'
  const target = findDropTarget(e)
  if (target) {
    const rect = (target.el as HTMLElement).getBoundingClientRect()
    const mid = rect.top + rect.height / 2
    dropIndicator.value = { y: e.clientY < mid ? rect.top : rect.bottom }
  } else {
    dropIndicator.value = null
  }
}

function onDragLeave() {
  dropIndicator.value = null
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  const type = e.dataTransfer?.getData('text/plain')
  dropIndicator.value = null
  if (!type) return
  const parent = findDropTarget(e)
  b.addElement(type, parent?.id)
}

interface DropHit { id: string; el: Element }
function findDropTarget(e: DragEvent): DropHit | null {
  const els = document.elementsFromPoint(e.clientX, e.clientY)
  for (const el of els) {
    const nodeEl = (el as HTMLElement).closest('[data-node-id]') as HTMLElement | null
    if (nodeEl?.dataset.nodeId) return { id: nodeEl.dataset.nodeId, el: nodeEl }
  }
  return null
}

function numVal(s: string | undefined): number {
  if (!s) return 0
  const n = parseFloat(s)
  return Number.isFinite(n) ? n : 0
}

const VOID_TAGS = new Set(['img', 'br', 'hr', 'input'])
</script>

<template>
  <div ref="containerRef" class="canvas-wrap">
    <!-- Rulers -->
    <div class="ruler ruler--corner" />
    <div ref="rulerH" class="ruler ruler--h" />
    <div ref="rulerV" class="ruler ruler--v" />

    <!-- Viewport -->
    <div
      ref="viewport"
      class="viewport"
      @click="onCanvasClick"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
    >
      <div
        ref="frame"
        class="frame"
        :class="['frame--' + b.canvas.breakpoint]"
        :style="{
          width: frameWidth ? frameWidth + 'px' : '100%',
          transform: `translate(${b.canvas.panX}px, ${b.canvas.panY}px) scale(${b.canvas.zoom})`,
        }"
      >
        <CanvasNode
          v-for="childId in b.page.value.nodes[b.page.value.rootId]?.children"
          :key="childId"
          :id="childId"
        />
      </div>

      <div v-if="dropIndicator" class="drop-indicator" :style="{ top: dropIndicator.y + 'px' }" />
    </div>
  </div>
</template>

<style scoped>
.canvas-wrap {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

/* ── Rulers ──────────────────────────────────────────────────────────────── */
.ruler {
  position: absolute;
  z-index: 15;
  background: var(--panel);
}
.ruler--corner {
  top: 0;
  left: 0;
  width: 24px;
  height: 24px;
  border-right: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  z-index: 16;
}
.ruler--h {
  top: 0;
  left: 24px;
  right: 0;
  height: 24px;
  border-bottom: 1px solid var(--border);
}
.ruler--v {
  top: 24px;
  left: 0;
  bottom: 0;
  width: 24px;
  border-right: 1px solid var(--border);
}

/* ── Viewport ────────────────────────────────────────────────────────────── */
.viewport {
  position: absolute;
  top: 24px;
  left: 24px;
  right: 0;
  bottom: 0;
  overflow: auto;
  display: flex;
  justify-content: center;
  padding: 32px;
  background:
    radial-gradient(circle at 1px 1px, var(--border) 1px, transparent 0) 0 0 / 20px 20px;
}

.frame {
  background: #fff;
  min-height: 100%;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  transform-origin: top center;
  transition: width var(--transition);
  position: relative;
}

.drop-indicator {
  position: fixed;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--accent);
  pointer-events: none;
  z-index: 100;
}
</style>
