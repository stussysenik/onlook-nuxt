<script setup lang="ts">
// ── Builder route ───────────────────────────────────────────────────────────
// The whole product lives here. Orchestrator: owns top-level layout and
// cross-panel wiring. Panels own their own logic.
//
// Layout follows Refactoring UI spacing scale:
//   • 4px icon gaps, 8px within groups, 12px input padding, 16px standard
//   • 24px section internal, 32px major separation
//   • Whitespace over borders for grouping

import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useBuilder } from '~/composables/useBuilder'
import BuilderToolbar from '~/components/BuilderToolbar.vue'
import ElementPalette from '~/components/ElementPalette.vue'
import BuilderCanvas from '~/components/BuilderCanvas.vue'
import PropsPanel from '~/components/PropsPanel.vue'
import LayersPanel from '~/components/LayersPanel.vue'
import ExportModal from '~/components/ExportModal.vue'

const b = useBuilder()

const exportOpen = ref(false)
const exportFormat = ref<'html' | 'vue'>('html')
const sidebarTab = ref<'elements' | 'layers'>('elements')

function openExport(fmt: 'html' | 'vue') {
  exportFormat.value = fmt
  exportOpen.value = true
}

function onAddElement(type: string) {
  b.addElement(type)
}

// ── Global keyboard shortcuts ───────────────────────────────────────────────
function onKey(e: KeyboardEvent) {
  const mod = e.metaKey || e.ctrlKey
  if (mod && e.key === 'z' && !e.shiftKey) {
    e.preventDefault()
    b.undo()
  } else if (mod && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
    e.preventDefault()
    b.redo()
  } else if (e.key === 'Escape') {
    b.clearSelection()
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && b.selectedId.value) {
    const tag = (e.target as HTMLElement)?.tagName
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      e.preventDefault()
      b.deleteNode(b.selectedId.value!)
    }
  } else if (mod && e.key === 'd' && b.selectedId.value) {
    e.preventDefault()
    b.duplicateNode(b.selectedId.value!)
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const pageName = computed(() => b.page.value.name)
</script>

<template>
  <div class="builder">
    <BuilderToolbar
      :page-name="pageName"
      :can-undo="b.canUndo.value"
      :can-redo="b.canRedo.value"
      :zoom="b.canvas.zoom"
      :breakpoint="b.canvas.breakpoint"
      @undo="b.undo"
      @redo="b.redo"
      @zoom-in="b.zoomIn"
      @zoom-out="b.zoomOut"
      @zoom-reset="b.zoomReset"
      @breakpoint="b.setBreakpoint"
      @export-html="openExport('html')"
      @export-vue="openExport('vue')"
    />

    <div class="builder__body">
      <!-- Left sidebar: elements + layers -->
      <aside class="sidebar sidebar--left">
        <div class="sidebar__tabs">
          <button
            class="tab"
            :class="{ 'tab--active': sidebarTab === 'elements' }"
            @click="sidebarTab = 'elements'"
          >
            Elements
          </button>
          <button
            class="tab"
            :class="{ 'tab--active': sidebarTab === 'layers' }"
            @click="sidebarTab = 'layers'"
          >
            Layers
          </button>
        </div>
        <div class="sidebar__body">
          <ElementPalette v-if="sidebarTab === 'elements'" @add="onAddElement" />
          <LayersPanel v-else />
        </div>
      </aside>

      <!-- Center: canvas -->
      <main class="stage">
        <BuilderCanvas />
      </main>

      <!-- Right sidebar: properties -->
      <aside class="sidebar sidebar--right">
        <PropsPanel />
      </aside>
    </div>

    <ExportModal
      v-if="exportOpen"
      :format="exportFormat"
      @close="exportOpen = false"
    />
  </div>
</template>

<style scoped>
.builder {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background: var(--bg);
}

.builder__body {
  display: flex;
  flex: 1;
  min-height: 0;
}

.sidebar {
  background: var(--panel);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.sidebar--left {
  width: var(--palette-w);
}
.sidebar--right {
  width: var(--props-w);
  border-right: none;
  border-left: 1px solid var(--border);
}

.sidebar__tabs {
  display: flex;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.tab {
  flex: 1;
  padding: var(--space-3) var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--text-dim);
  border-bottom: 2px solid transparent;
  transition: var(--transition);
}
.tab:hover {
  color: var(--text-body);
  background: var(--panel-2);
}
.tab--active {
  color: var(--accent);
  border-bottom-color: var(--accent);
}

.sidebar__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.stage {
  flex: 1;
  min-width: 0;
  position: relative;
  overflow: hidden;
}
</style>
