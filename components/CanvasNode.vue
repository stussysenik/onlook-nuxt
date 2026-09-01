<script setup lang="ts">
// ── Recursive canvas node renderer ──────────────────────────────────────────
// Purely presentational. Moveable (at the canvas level) handles all
// drag/resize/rotate — it targets elements via [data-node-id]. This component
// just renders the real DOM with inline styles so it's WYSIWYG.

import { computed } from 'vue'
import { useBuilder } from '~/composables/useBuilder'
import type { Node } from '~/lib/types'

const props = defineProps<{ id: string }>()
const b = useBuilder()

const node = computed<Node>(() => b.getNode(props.id)!)
const selected = computed(() => b.selection.ids.includes(props.id))
const hovered = computed(() => b.hover.id === props.id)
const isContainer = computed(() =>
  node.value.children.length > 0 ||
  ['div', 'section', 'main', 'header', 'footer', 'nav', 'aside', 'article', 'form', 'ul', 'ol'].includes(node.value.tag),
)

const VOID_TAGS = new Set(['img', 'br', 'hr', 'input'])

function onSelect(e: MouseEvent) {
  e.stopPropagation()
  b.select(props.id, e.metaKey || e.ctrlKey)
}
function onHover(id: string | null) {
  b.hoverId(id)
}
</script>

<template>
  <div
    v-if="node"
    class="cn"
    :class="{
      'cn--selected': selected,
      'cn--hovered': hovered && !selected,
    }"
    :data-node-id="node.id"
    :style="node.styles"
    @click="onSelect"
    @mouseenter="onHover(node.id)"
    @mouseleave="onHover(null)"
  >
    <component :is="node.tag">
      <template v-if="!VOID_TAGS.has(node.tag)">
        <span v-if="node.text">{{ node.text }}</span>
        <CanvasNode v-for="childId in node.children" :key="childId" :id="childId" />
      </template>
    </component>
  </div>
</template>

<style scoped>
.cn {
  position: relative;
  outline: 1px solid transparent;
  outline-offset: -1px;
  transition: outline-color var(--transition);
}
.cn--hovered {
  outline-color: rgba(79, 70, 229, 0.35);
}
.cn--selected {
  outline-color: var(--accent);
  outline-width: 2px;
}
</style>
