<script setup lang="ts">
// ── Top toolbar ─────────────────────────────────────────────────────────────
// Undo/redo, zoom, breakpoint switcher, export. Uses Phosphor icons throughout.
// Stateless — emits intents to the page.

import PhIcon from '~/components/PhIcon.vue'

defineProps<{
  pageName: string
  canUndo: boolean
  canRedo: boolean
  zoom: number
  breakpoint: 'desktop' | 'tablet' | 'mobile'
}>()

const emit = defineEmits<{
  undo: []
  redo: []
  'zoom-in': []
  'zoom-out': []
  'zoom-reset': []
  breakpoint: [bp: 'desktop' | 'tablet' | 'mobile']
  'export-html': []
  'export-vue': []
}>()

// Explicit handler functions ensure proper event binding during SSR hydration.
// Vue 3.4+ event delegation can fail for inline-bound emit() calls on cached elements.
function onUndo() { emit('undo') }
function onRedo() { emit('redo') }
function onZoomIn() { emit('zoom-in') }
function onZoomOut() { emit('zoom-out') }
function onZoomReset() { emit('zoom-reset') }
function onExportHtml() { emit('export-html') }
function onExportVue() { emit('export-vue') }
function onBreakpoint(bp: 'desktop' | 'tablet' | 'mobile') { emit('breakpoint', bp) }

const breakpoints: { key: 'desktop' | 'tablet' | 'mobile'; label: string; icon: string }[] = [
  { key: 'desktop', label: 'Desktop', icon: 'monitor' },
  { key: 'tablet', label: 'Tablet', icon: 'device-tablet' },
  { key: 'mobile', label: 'Mobile', icon: 'device-mobile' },
]
</script>

<template>
  <header class="toolbar">
    <!-- Brand -->
    <div class="toolbar__brand">
      <span class="logo">◆</span>
      <span class="brand-name truncate">Onlook</span>
      <span class="page-name truncate">{{ pageName }}</span>
    </div>

    <!-- Center controls -->
    <div class="toolbar__center">
      <!-- Undo / Redo -->
      <div class="group">
        <button class="icon-btn" :disabled="!canUndo" title="Undo (⌘Z)" @click="emit('undo')">
          <PhIcon name="arrow-counter-clockwise" :size="16" />
        </button>
        <button class="icon-btn" :disabled="!canRedo" title="Redo (⌘⇧Z)" @click="emit('redo')">
          <PhIcon name="arrow-clockwise" :size="16" />
        </button>
      </div>

      <div class="divider" />

      <!-- Breakpoints -->
      <div class="group bp-group">
        <button
          v-for="bp in breakpoints"
          :key="bp.key"
          class="bp-btn"
          :class="{ 'bp-btn--active': breakpoint === bp.key }"
          :title="bp.label"
          @click="emit('breakpoint', bp.key)"
        >
          <PhIcon :name="bp.icon" :size="15" />
        </button>
      </div>

      <div class="divider" />

      <!-- Zoom -->
      <div class="group">
        <button class="icon-btn" title="Zoom out" @click="emit('zoom-out')">
          <PhIcon name="minus" :size="16" />
        </button>
        <button class="zoom-level" title="Reset zoom" @click="emit('zoom-reset')">
          {{ Math.round(zoom * 100) }}%
        </button>
        <button class="icon-btn" title="Zoom in" @click="emit('zoom-in')">
          <PhIcon name="plus" :size="16" />
        </button>
      </div>
    </div>

    <!-- Right: export -->
    <div class="toolbar__right">
      <button class="btn btn--ghost" title="Export as HTML" @click="emit('export-html')">
        <PhIcon name="file-html" :size="14" />
        HTML
      </button>
      <button class="btn btn--primary" title="Export as Vue SFC" @click="emit('export-vue')">
        <PhIcon name="file-vue" :size="14" />
        Export Vue
      </button>
    </div>
  </header>
</template>

<style scoped>
.toolbar {
  height: var(--toolbar-h);
  background: var(--panel);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  padding: 0 var(--space-3);
  gap: var(--space-3);
  flex-shrink: 0;
  z-index: 20;
}

.toolbar__brand {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  flex-shrink: 0;
}
.logo {
  color: var(--accent);
  font-size: 18px;
  font-weight: var(--font-weight-bold);
}
.brand-name {
  font-weight: var(--font-weight-bold);
  font-size: var(--text-base);
}
.page-name {
  font-size: var(--text-sm);
  color: var(--text-dim);
  border-left: 1px solid var(--border);
  padding-left: var(--space-2);
}

.toolbar__center {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
}

.group {
  display: flex;
  align-items: center;
  gap: 2px;
}

.icon-btn {
  width: 32px;
  height: 32px;
  border-radius: var(--radius);
  display: grid;
  place-items: center;
  color: var(--text);
  transition: var(--transition);
}
.icon-btn:hover:not(:disabled) {
  background: var(--panel-2);
}
.icon-btn:disabled {
  opacity: 0.3;
  cursor: default;
}

.divider {
  width: 1px;
  height: 24px;
  background: var(--border);
}

.zoom-level {
  min-width: 48px;
  text-align: center;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--text-dim);
  padding: var(--space-1);
  border-radius: var(--radius);
  transition: var(--transition);
}
.zoom-level:hover {
  background: var(--panel-2);
  color: var(--text-body);
}

.bp-group {
  background: var(--panel-2);
  border-radius: var(--radius);
  padding: 2px;
}
.bp-btn {
  width: 32px;
  height: 28px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  color: var(--text-dim);
  transition: var(--transition);
}
.bp-btn:hover {
  color: var(--text-body);
}
.bp-btn--active {
  background: var(--panel);
  color: var(--accent);
  box-shadow: var(--shadow-xs);
}

.toolbar__right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
}

.btn {
  height: 32px;
  padding: 0 var(--space-3);
  border-radius: var(--radius);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  display: flex;
  align-items: center;
  gap: var(--space-1);
  transition: var(--transition);
}
.btn--ghost {
  color: var(--text-dim);
  border: 1px solid var(--border);
}
.btn--ghost:hover {
  color: var(--text-body);
  border-color: var(--border-strong);
}
.btn--primary {
  background: var(--accent);
  color: #fff;
}
.btn--primary:hover {
  background: var(--accent-hover);
}
</style>
