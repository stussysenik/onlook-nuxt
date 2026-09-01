<script setup lang="ts">
// ── Layers / tree panel ──────────────────────────────────────────────────────
// Mirrors the node tree. Click to select, drag to reorder. Collapsible nodes.
// Phosphor icons for each tag type.

import { ref, computed } from 'vue'
import { useBuilder } from '~/composables/useBuilder'
import PhIcon from '~/components/PhIcon.vue'

const b = useBuilder()
const collapsed = ref<Set<string>>(new Set())

function isCollapsed(id: string): boolean {
  return collapsed.value.has(id)
}

function toggleCollapse(id: string) {
  if (collapsed.value.has(id)) collapsed.value.delete(id)
  else collapsed.value.add(id)
}

function isSelected(id: string): boolean {
  return b.selection.ids.includes(id)
}

function isContainer(id: string): boolean {
  const n = b.getNode(id)
  return !!n && n.children.length > 0
}

// Drag-to-reorder state
const dragId = ref<string | null>(null)
const dropOn = ref<{ id: string; pos: 'before' | 'inside' | 'after' } | null>(null)

function onDragStart(id: string, e: DragEvent) {
  dragId.value = id
  e.dataTransfer?.setData('text/plain', id)
  e.dataTransfer!.effectAllowed = 'move'
}

function onDragOver(id: string, e: DragEvent) {
  e.preventDefault()
  e.dataTransfer!.dropEffect = 'move'
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const ratio = (e.clientY - rect.top) / rect.height
  let pos: 'before' | 'inside' | 'after'
  if (ratio < 0.25) pos = 'before'
  else if (ratio > 0.75) pos = 'after'
  else pos = 'inside'
  dropOn.value = { id, pos }
}

function onDrop(targetId: string, e: DragEvent) {
  e.preventDefault()
  const fromId = e.dataTransfer?.getData('text/plain')
  const drop = dropOn.value
  dropOn.value = null
  dragId.value = null
  if (!fromId || fromId === targetId) return

  const target = b.getNode(targetId)
  if (!target || !drop) return

  if (drop.pos === 'inside') {
    b.move(fromId, targetId, b.getNode(targetId)!.children.length)
  } else {
    if (!target.parentId) return
    const parent = b.getNode(target.parentId)
    if (!parent) return
    const idx = parent.children.indexOf(targetId)
    const toIndex = drop.pos === 'before' ? idx : idx + 1
    b.move(fromId, target.parentId, toIndex)
  }
}

function onDragEnd() {
  dragId.value = null
  dropOn.value = null
}

const rootChildren = computed(() => {
  const root = b.page.value.nodes[b.page.value.rootId]
  return root?.children ?? []
})

function onSelect(id: string) { b.select(id) }

const TAG_ICONS: Record<string, string> = {
  section: 'rectangle',
  div: 'square',
  h1: 'text-t',
  h2: 'text-t',
  h3: 'text-t',
  p: 'paragraph',
  button: 'cursor',
  img: 'image',
  a: 'link',
  hr: 'minus',
  span: 'dots-three',
  ul: 'list-bullets',
  li: 'dot',
}

function tagIcon(tag: string) {
  return TAG_ICONS[tag] ?? 'dots-three'
}
</script>

<template>
  <div class="layers">
    <div v-if="rootChildren.length === 0" class="layers__empty">
      <p>No elements yet.</p>
      <span>Add one from the Elements tab.</span>
    </div>

    <div
      v-for="id in rootChildren"
      :key="id"
      class="layer-row"
    >
      <LayerItem
        :id="id"
        :depth="0"
        :selected="isSelected(id)"
        :collapsed="isCollapsed(id)"
        :is-container="isContainer(id)"
        :drag-id="dragId"
        :drop-on="dropOn"
        :tag-icon="tagIcon"
        @select="onSelect"
        @toggle-collapse="toggleCollapse"
        @dragstart="onDragStart"
        @dragover="onDragOver"
        @drop="onDrop"
        @dragend="onDragEnd"
      />
    </div>
  </div>
</template>

<style scoped>
.layers {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.layers__empty {
  padding: 24px 12px;
  text-align: center;
  color: var(--text-dim);
  font-size: 12px;
}
.layers__empty p {
  margin: 0 0 4px;
  font-weight: 500;
}
.layers__empty span {
  color: var(--text-faint);
  font-size: 11px;
}
</style>
