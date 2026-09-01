<script setup lang="ts">
// ── Phosphor Icon wrapper ─────────────────────────────────────────────────────
// Renders a Phosphor icon by kebab-case name. All icons are statically
// imported from the package's main entry so Vite can tree-shake them.
//
// Usage:
//   <PhIcon name="arrow-counter-clockwise" :size="16" />
//   <PhIcon name="monitor" :size="15" weight="duotone" />

import { computed } from 'vue'
import {
  PhArrowCounterClockwise,
  PhArrowClockwise,
  PhCaretDown,
  PhCaretRight,
  PhCheck,
  PhCopy,
  PhCursor,
  PhDeviceMobile,
  PhDeviceTablet,
  PhDotsSix,
  PhDotsThree,
  PhDot,
  PhDownloadSimple,
  PhEyedropper,
  PhFileHtml,
  PhFileVue,
  PhImage,
  PhLink,
  PhListBullets,
  PhMinus,
  PhMonitor,
  PhParagraph,
  PhPlus,
  PhRectangle,
  PhSquare,
  PhTextT,
  PhX,
} from '@phosphor-icons/vue'

const props = defineProps<{
  name: string
  size?: number | string
  weight?: 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
  color?: string
}>()

const ICON_MAP: Record<string, any> = {
  'arrow-counter-clockwise': PhArrowCounterClockwise,
  'arrow-clockwise': PhArrowClockwise,
  'caret-down': PhCaretDown,
  'caret-right': PhCaretRight,
  'check': PhCheck,
  'copy': PhCopy,
  'cursor': PhCursor,
  'device-mobile': PhDeviceMobile,
  'device-tablet': PhDeviceTablet,
  'dots-six': PhDotsSix,
  'dots-three': PhDotsThree,
  'dot': PhDot,
  'download-simple': PhDownloadSimple,
  'eyedropper': PhEyedropper,
  'file-html': PhFileHtml,
  'file-vue': PhFileVue,
  'image': PhImage,
  'link': PhLink,
  'list-bullets': PhListBullets,
  'minus': PhMinus,
  'monitor': PhMonitor,
  'paragraph': PhParagraph,
  'plus': PhPlus,
  'rectangle': PhRectangle,
  'square': PhSquare,
  'text-t': PhTextT,
  'x': PhX,
}

const iconComponent = computed(() => ICON_MAP[props.name] ?? PhDotsThree)
</script>

<template>
  <component
    :is="iconComponent"
    :size="size"
    :weight="weight"
    :color="color"
  />
</template>
