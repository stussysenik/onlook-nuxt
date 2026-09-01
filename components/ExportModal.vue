<script setup lang="ts">
// ── Export modal (Ark UI Dialog) ──────────────────────────────────────────────
// Shows generated code with copy + download. Uses Ark UI Dialog for accessible
// focus management, ESC handling, backdrop dismiss. Phosphor icons throughout.

import { ref, computed } from 'vue'
import { useBuilder } from '~/composables/useBuilder'
import { exportHtml, exportVue } from '~/lib/export'
import {
  DialogRoot,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogCloseTrigger,
} from '@ark-ui/vue'
import PhIcon from '~/components/PhIcon.vue'

const props = defineProps<{ format: 'html' | 'vue' }>()
const emit = defineEmits<{ close: [] }>()

const b = useBuilder()
const copied = ref(false)

const code = computed(() => {
  const page = b.page.value
  return props.format === 'html' ? exportHtml(page) : exportVue(page)
})

const fileExt = computed(() => (props.format === 'html' ? 'html' : 'vue'))
const fileName = computed(() => `${b.page.value.name.toLowerCase().replace(/\s+/g, '-')}.${fileExt.value}`)

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = code.value
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  }
}

function download() {
  const blob = new Blob([code.value], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName.value
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <DialogRoot
    :open="true"
    @open-change="() => emit('close')"
    @interact-outside="() => emit('close')"
  >
    <DialogBackdrop class="dm-overlay" />
    <DialogContent class="dm" role="dialog" aria-modal="true" :aria-label="`Export ${format === 'html' ? 'HTML' : 'Vue SFC'}`">
      <header class="dm__header">
        <div class="row gap-3">
          <span class="dm__badge">
            <PhIcon :name="format === 'html' ? 'file-html' : 'file-vue'" :size="12" />
            {{ format === 'html' ? 'HTML' : 'Vue' }}
          </span>
          <DialogTitle class="dm__title">Export {{ format === 'html' ? 'HTML' : 'Vue SFC' }}</DialogTitle>
        </div>
        <DialogCloseTrigger class="dm__close" title="Close (Esc)">
          <PhIcon name="x" :size="18" />
        </DialogCloseTrigger>
      </header>

      <div class="dm__body">
        <DialogDescription class="sr-only">
          Generated {{ format === 'html' ? 'HTML' : 'Vue SFC' }} code for {{ b.page.value.name }}
        </DialogDescription>
        <pre class="dm__code"><code>{{ code }}</code></pre>
      </div>

      <footer class="dm__footer">
        <span class="dm__hint">Clean, production-ready code. No runtime dependencies.</span>
        <div class="row gap-2">
          <button class="btn btn--ghost" @click="download">
            <PhIcon name="download-simple" :size="14" />
            Download .{{ fileExt }}
          </button>
          <button class="btn btn--primary" @click="copy">
            <PhIcon v-if="copied" name="check" :size="14" />
            <PhIcon v-else name="copy" :size="14" />
            {{ copied ? 'Copied!' : 'Copy code' }}
          </button>
        </div>
      </footer>
    </DialogContent>
  </DialogRoot>
</template>

<style scoped>
.dm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  z-index: 100;
  animation: dm-fade 0.15s var(--ease-out);
}
@keyframes dm-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

.dm {
  background: var(--panel);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-xl);
  width: min(860px, 100%);
  max-height: 86vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 101;
  animation: dm-pop 0.2s var(--ease-out);
}
@keyframes dm-pop {
  from { transform: translate(-50%, -50%) scale(0.96); opacity: 0; }
  to { transform: translate(-50%, -50%) scale(1); opacity: 1; }
}

.dm__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-6);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.dm__badge {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-bold);
  color: var(--accent);
  background: var(--accent-soft);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
}
.dm__title {
  font-size: var(--text-md);
  font-weight: var(--font-weight-semibold);
  margin: 0;
}
.dm__close {
  width: 32px;
  height: 32px;
  border-radius: var(--radius);
  color: var(--text-dim);
  display: grid;
  place-items: center;
  transition: var(--transition);
}
.dm__close:hover {
  background: var(--panel-2);
  color: var(--text);
}

.dm__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  background: #1e1e2e;
}
.dm__code {
  margin: 0;
  padding: var(--space-6);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
  color: #cdd6f4;
  white-space: pre;
  overflow-x: auto;
  tab-size: 2;
}

.dm__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-6);
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}
.dm__hint {
  font-size: var(--text-sm);
  color: var(--text-faint);
}

.btn {
  height: 36px;
  padding: 0 var(--space-4);
  border-radius: var(--radius);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  transition: var(--transition);
}
.btn--ghost {
  color: var(--text-dim);
  border: 1px solid var(--border);
}
.btn--ghost:hover {
  color: var(--text-body);
  border-color: var(--border-strong);
  background: var(--panel-2);
}
.btn--primary {
  background: var(--accent);
  color: #fff;
}
.btn--primary:hover {
  background: var(--accent-hover);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
