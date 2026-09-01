<script setup lang="ts">
// ── Recursive layer row ──────────────────────────────────────────────────────
// One row in the layers tree. Shows label, selection state, collapse toggle,
// drag-to-reorder affordances. Phosphor icons for each tag type.

import { useBuilder } from '~/composables/useBuilder'
import PhIcon from '~/components/PhIcon.vue'

const props = defineProps<{
  id: string
  depth: number
  selected: boolean
  collapsed: boolean
  isContainer: boolean
  dragId: string | null
  dropOn: { id: string; pos: 'before' | 'inside' | 'after' } | null
  tagIcon: Function
}>()

const emit = defineEmits<{
  select: [id: string]
  'toggle-collapse': [id: string]
  dragstart: [id: string, e: DragEvent]
  dragover: [id: string, e: DragEvent]
  drop: [id: string, e: DragEvent]
  dragend: []
}>()

const b = useBuilder()

function node() {
  return b.getNode(props.id)
}

function children(): string[] {
  const n = node()
  return n?.children ?? []
}

function dropClass(): string {
  if (props.dropOn?.id !== props.id) return ''
  return 'drop--' + props.dropOn.pos
}

function onSelect(id: string) { emit('select', id) }
function onToggle(id: string) { emit('toggle-collapse', id) }
function onDragStart(id: string, e: DragEvent) { emit('dragstart', id, e) }
function onDragOver(id: string, e: DragEvent) { emit('dragover', id, e) }
function onDrop(id: string, e: DragEvent) { emit('drop', id, e) }
</script>

<template>
  <div v-if="node()" class="lr" :class="{ 'lr--dragging': dragId === id }">
    <!-- Drop before line -->
    <div
      v-if="dropOn?.id === id && dropOn.pos === 'before'"
      class="drop-line drop-line--before"
    />

    <div
      class="lr__row"
      :class="{
        'lr__row--selected': selected,
        'lr__row--container': isContainer,
        [dropClass()]: true,
      }"
      :style="{ paddingLeft: depth * 16 + 8 + 'px' }"
      draggable="true"
      @click="emit('select', id)"
      @dragstart="emit('dragstart', id, $event)"
      @dragover.prevent="emit('dragover', id, $event)"
      @drop="emit('drop', id, $event)"
      @dragend="emit('dragend')"
    >
      <button
        v-if="isContainer"
        class="lr__caret"
        @click.stop="emit('toggle-collapse', id)"
      >
        <PhIcon v-if="collapsed" name="caret-right" :size="10" />
        <PhIcon v-else name="caret-down" :size="10" />
      </button>
      <span v-else class="lr__caret lr__caret--spacer" />

      <span class="lr__icon">
        <PhIcon :name="tagIcon(node()!.tag)" :size="12" />
      </span>
      <span class="lr__label truncate">{{ node()!.label }}</span>
      <span class="lr__tag">{{ node()!.tag }}</span>
    </div>

    <!-- Children -->
    <div v-if="isContainer && !collapsed" class="lr__children">
      <LayerItem
        v-for="childId in children()"
        :key="childId"
        :id="childId"
        :depth="depth + 1"
        :selected="b.selection.ids.includes(childId)"
        :collapsed="false"
        :is-container="(b.getNode(childId)?.children.length ?? 0) > 0"
        :drag-id="dragId"
        :drop-on="dropOn"
        :tag-icon="tagIcon"
        @select="onSelect"
        @toggle-collapse="onToggle"
        @dragstart="onDragStart"
        @dragover="onDragOver"
        @drop="onDrop"
        @dragend="emit('dragend')"
      />
    </div>

    <!-- Drop after line -->
    <div
      v-if="dropOn?.id === id && dropOn.pos === 'after'"
      class="drop-line drop-line--after"
    />
  </div>
</template>

<style scoped>
.lr {
  position: relative;
}

.lr__row {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-2);
  border-radius: var(--radius);
  cursor: pointer;
  transition: var(--transition);
  border: 1px solid transparent;
}
.lr__row:hover {
  background: var(--panel-2);
}
.lr__row--selected {
  background: var(--accent-soft);
  color: var(--accent);
}
.lr__row--selected .lr__tag {
  color: var(--accent);
  background: #fff;
}

.lr__caret {
  width: 16px;
  height: 16px;
  display: grid;
  place-items: center;
  color: var(--text-faint);
  flex-shrink: 0;
  border-radius: var(--radius-sm);
}
.lr__caret:hover {
  background: var(--border);
  color: var(--text);
}
.lr__caret--spacer {
  pointer-events: none;
}

.lr__icon {
  color: var(--text-faint);
  width: 18px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.lr__row--selected .lr__icon {
  color: var(--accent);
}

.lr__label {
  flex: 1;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
}

.lr__tag {
  font-size: 10px;
  color: var(--text-faint);
  background: var(--panel-2);
  padding: 1px var(--space-1);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  flex-shrink: 0;
}

.lr--dragging {
  opacity: 0.4;
}

/* Drop indicators */
.drop-line {
  height: 2px;
  background: var(--accent);
  margin: 0 var(--space-2);
  border-radius: 1px;
  position: relative;
}
.drop-line::before {
  content: '';
  position: absolute;
  left: -4px;
  top: -3px;
  width: 8px;
  height: 8px;
  background: var(--accent);
  border-radius: 50%;
}

.drop--inside {
  border-color: var(--accent) !important;
  background: var(--accent-soft) !important;
}
</style>
