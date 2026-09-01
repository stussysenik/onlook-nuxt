<script setup lang="ts">
// ── Element palette ──────────────────────────────────────────────────────────
// Draggable source for each primitive. Uses native HTML5 drag so the canvas
// can accept drops. Click also adds to canvas. Phosphor icons for each type.

import PhIcon from '~/components/PhIcon.vue'
import { ELEMENTS } from '~/lib/elements'

const emit = defineEmits<{ add: [type: string] }>()

function onDragStart(e: DragEvent, type: string) {
  e.dataTransfer?.setData('text/plain', type)
  e.dataTransfer!.effectAllowed = 'copy'
}

function onClick(type: string) {
  emit('add', type)
}

const ICON_MAP: Record<string, string> = {
  section: 'rectangle',
  container: 'square',
  heading: 'text-t',
  text: 'paragraph',
  button: 'cursor',
  image: 'image',
  link: 'link',
  divider: 'minus',
}

function iconFor(type: string) {
  return ICON_MAP[type] ?? 'square'
}
</script>

<template>
  <div class="palette">
    <div class="palette__section">
      <span class="palette__label">Layout</span>
      <div class="palette__grid">
        <div
          v-for="el in ELEMENTS.filter((e) => e.container)"
          :key="el.type"
          class="palette-item"
          draggable="true"
          :title="`Drag to canvas, or click to add ${el.label}`"
          @dragstart="onDragStart($event, el.type)"
          @click="onClick(el.type)"
        >
          <span class="palette-item__icon">
            <PhIcon :name="iconFor(el.type)" :size="20" weight="duotone" />
          </span>
          <span class="palette-item__label">{{ el.label }}</span>
        </div>
      </div>
    </div>

    <div class="palette__section">
      <span class="palette__label">Content</span>
      <div class="palette__grid">
        <div
          v-for="el in ELEMENTS.filter((e) => !e.container)"
          :key="el.type"
          class="palette-item"
          draggable="true"
          :title="`Drag to canvas, or click to add ${el.label}`"
          @dragstart="onDragStart($event, el.type)"
          @click="onClick(el.type)"
        >
          <span class="palette-item__icon">
            <PhIcon :name="iconFor(el.type)" :size="20" weight="duotone" />
          </span>
          <span class="palette-item__label">{{ el.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.palette {
  padding: var(--space-3);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.palette__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.palette__label {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-bold);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-faint);
  padding: 0 var(--space-1);
}

.palette__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
}

.palette-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-3) var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
  cursor: grab;
  transition: var(--transition);
  user-select: none;
}
.palette-item:hover {
  border-color: var(--accent);
  background: var(--accent-soft);
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}
.palette-item:active {
  cursor: grabbing;
  transform: translateY(0);
}

.palette-item__icon {
  color: var(--text-dim);
  display: grid;
  place-items: center;
}
.palette-item:hover .palette-item__icon {
  color: var(--accent);
}
.palette-item__label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-dim);
}
.palette-item:hover .palette-item__label {
  color: var(--accent);
}
</style>
