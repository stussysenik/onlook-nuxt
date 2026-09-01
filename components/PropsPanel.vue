<script setup lang="ts">
// ── Properties inspector ─────────────────────────────────────────────────────
// Edits the selected node: text content, HTML props, and inline styles.
// Uses Ark UI Collapsible for groups, proper spacing scale, Phosphor icons.
// Every keystroke writes through the builder composable → undoable.

import { ref, computed, watch } from 'vue'
import { useBuilder } from '~/composables/useBuilder'
import ColorInput from '~/components/ColorInput.vue'
import PhIcon from '~/components/PhIcon.vue'

const b = useBuilder()

const openGroups = ref<Record<string, boolean>>({
  text: true,
  props: true,
  layout: true,
  appearance: true,
  typography: true,
  other: true,
})

function toggle(g: string) {
  openGroups.value[g] = !openGroups.value[g]
}

// ── Style groups ────────────────────────────────────────────────────────────
const LAYOUT_KEYS = ['display', 'flexDirection', 'justifyContent', 'alignItems', 'gap', 'width', 'height', 'minHeight', 'padding', 'margin', 'position']
const APPEARANCE_KEYS = ['backgroundColor', 'borderRadius', 'border', 'borderWidth', 'borderColor', 'borderStyle', 'opacity', 'boxShadow']
const TYPO_KEYS = ['color', 'fontSize', 'fontWeight', 'fontFamily', 'textAlign', 'lineHeight', 'letterSpacing']
const ALL_GROUPED = [...LAYOUT_KEYS, ...APPEARANCE_KEYS, ...TYPO_KEYS]

const node = computed(() => b.selectedNode.value)

const styleDraft = ref<Record<string, string>>({})

watch(
  node,
  (n) => {
    styleDraft.value = n ? { ...n.styles } : {}
  },
  { immediate: true },
)

const rawStyles = computed(() => Object.keys(styleDraft.value).filter((k) => !ALL_GROUPED.includes(k)))

function setStyle(key: string, value: string) {
  if (!node.value) return
  styleDraft.value[key] = value
  b.updateStyle(node.value.id, key, value)
}

function setProp(key: string, value: string) {
  if (!node.value) return
  b.updateProp(node.value.id, key, value)
}

function setTextValue(value: string) {
  if (!node.value) return
  b.updateText(node.value.id, value)
}

// Presets
const FLEX_DIRECTIONS = ['row', 'column', 'row-reverse', 'column-reverse']
const DISPLAYS = ['block', 'flex', 'grid', 'inline-block', 'none']
const WEIGHTS = ['300', '400', '500', '600', '700', '800']
const TEXT_ALIGN = ['left', 'center', 'right']
</script>

<template>
  <div class="props">
    <!-- Empty state -->
    <div v-if="!node" class="props__empty">
      <div class="props__empty-icon">
        <PhIcon name="dots-six" :size="28" weight="duotone" />
      </div>
      <p class="props__empty-title">No element selected</p>
      <span class="props__empty-hint">Select an element on the canvas to edit its properties.</span>
    </div>

    <template v-else>
      <!-- Header -->
      <div class="props__header">
        <span class="props__node-tag">{{ node.tag }}</span>
        <span class="props__node-label truncate">{{ node.label }}</span>
      </div>

      <!-- Text content -->
      <div v-if="node.text !== undefined" class="group">
        <button class="group__title" @click="toggle('text')">
          <PhIcon name="caret-right" :size="10" class="caret" :class="{ 'caret--open': openGroups.text }" />
          <span>Content</span>
        </button>
        <div v-show="openGroups.text" class="group__body">
          <textarea
            :value="node.text"
            rows="3"
            class="input input--area"
            @input="setTextValue(($event.target as HTMLTextAreaElement).value)"
          />
        </div>
      </div>

      <!-- HTML Props -->
      <div class="group">
        <button class="group__title" @click="toggle('props')">
          <PhIcon name="caret-right" :size="10" class="caret" :class="{ 'caret--open': openGroups.props }" />
          <span>Attributes</span>
        </button>
        <div v-show="openGroups.props" class="group__body">
          <div v-for="(val, key) in node.props" :key="key" class="field">
            <label class="field__label">{{ key }}</label>
            <input :value="val" class="input" @input="setProp(key, ($event.target as HTMLInputElement).value)" />
          </div>
          <button class="add-btn" @click="setProp('data-id', '')">
            <PhIcon name="plus" :size="12" />
            Add attribute
          </button>
        </div>
      </div>

      <!-- Layout -->
      <div class="group">
        <button class="group__title" @click="toggle('layout')">
          <PhIcon name="caret-right" :size="10" class="caret" :class="{ 'caret--open': openGroups.layout }" />
          <span>Layout</span>
        </button>
        <div v-show="openGroups.layout" class="group__body">
          <div class="field">
            <label class="field__label">display</label>
            <select :value="styleDraft.display" class="input" @change="setStyle('display', ($event.target as HTMLSelectElement).value)">
              <option v-for="d in DISPLAYS" :key="d" :value="d">{{ d }}</option>
            </select>
          </div>
          <div v-if="styleDraft.display === 'flex'" class="field">
            <label class="field__label">direction</label>
            <div class="seg">
              <button
                v-for="d in FLEX_DIRECTIONS"
                :key="d"
                class="seg__btn"
                :class="{ 'seg__btn--active': styleDraft.flexDirection === d }"
                :title="d"
                @click="setStyle('flexDirection', d)"
              >
                {{ d === 'row' || d === 'row-reverse' ? '↔' : '↕' }}
              </button>
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label class="field__label">width</label>
              <input :value="styleDraft.width" class="input" placeholder="auto" @input="setStyle('width', ($event.target as HTMLInputElement).value)" />
            </div>
            <div class="field">
              <label class="field__label">height</label>
              <input :value="styleDraft.height" class="input" placeholder="auto" @input="setStyle('height', ($event.target as HTMLInputElement).value)" />
            </div>
          </div>
          <div class="field">
            <label class="field__label">padding</label>
            <input :value="styleDraft.padding" class="input" placeholder="0" @input="setStyle('padding', ($event.target as HTMLInputElement).value)" />
          </div>
          <div class="field">
            <label class="field__label">gap</label>
            <input :value="styleDraft.gap" class="input" placeholder="0" @input="setStyle('gap', ($event.target as HTMLInputElement).value)" />
          </div>
        </div>
      </div>

      <!-- Appearance -->
      <div class="group">
        <button class="group__title" @click="toggle('appearance')">
          <PhIcon name="caret-right" :size="10" class="caret" :class="{ 'caret--open': openGroups.appearance }" />
          <span>Appearance</span>
        </button>
        <div v-show="openGroups.appearance" class="group__body">
          <div class="field">
            <label class="field__label">background</label>
            <ColorInput :model-value="styleDraft.backgroundColor || '#000000'" @update:model-value="setStyle('backgroundColor', $event)" />
          </div>
          <div class="field">
            <label class="field__label">border radius</label>
            <input :value="styleDraft.borderRadius" class="input" placeholder="0" @input="setStyle('borderRadius', ($event.target as HTMLInputElement).value)" />
          </div>
          <div class="field">
            <label class="field__label">border</label>
            <input :value="styleDraft.border" class="input" placeholder="none" @input="setStyle('border', ($event.target as HTMLInputElement).value)" />
          </div>
          <div class="field">
            <label class="field__label">opacity</label>
            <input :value="styleDraft.opacity" type="range" min="0" max="1" step="0.05" class="range" @input="setStyle('opacity', ($event.target as HTMLInputElement).value)" />
          </div>
        </div>
      </div>

      <!-- Typography -->
      <div class="group">
        <button class="group__title" @click="toggle('typography')">
          <PhIcon name="caret-right" :size="10" class="caret" :class="{ 'caret--open': openGroups.typography }" />
          <span>Typography</span>
        </button>
        <div v-show="openGroups.typography" class="group__body">
          <div class="field">
            <label class="field__label">color</label>
            <ColorInput :model-value="styleDraft.color || '#000000'" @update:model-value="setStyle('color', $event)" />
          </div>
          <div class="field-row">
            <div class="field">
              <label class="field__label">size</label>
              <input :value="styleDraft.fontSize" class="input" placeholder="16px" @input="setStyle('fontSize', ($event.target as HTMLInputElement).value)" />
            </div>
            <div class="field">
              <label class="field__label">weight</label>
              <select :value="styleDraft.fontWeight" class="input" @change="setStyle('fontWeight', ($event.target as HTMLSelectElement).value)">
                <option v-for="w in WEIGHTS" :key="w" :value="w">{{ w }}</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label class="field__label">align</label>
            <div class="seg">
              <button
                v-for="a in TEXT_ALIGN"
                :key="a"
                class="seg__btn"
                :class="{ 'seg__btn--active': styleDraft.textAlign === a }"
                @click="setStyle('textAlign', a)"
              >
                {{ a === 'left' ? '⫿' : a === 'center' ? '⫿|' : '|⫿' }}
              </button>
            </div>
          </div>
          <div class="field">
            <label class="field__label">line height</label>
            <input :value="styleDraft.lineHeight" class="input" placeholder="1.5" @input="setStyle('lineHeight', ($event.target as HTMLInputElement).value)" />
          </div>
        </div>
      </div>

      <!-- Raw styles -->
      <div v-if="rawStyles.length" class="group">
        <button class="group__title group__title--dim" @click="toggle('other')">
          <PhIcon name="caret-right" :size="10" class="caret" :class="{ 'caret--open': openGroups.other }" />
          <span>Other styles</span>
        </button>
        <div v-show="openGroups.other" class="group__body">
          <div v-for="k in rawStyles" :key="k" class="field">
            <label class="field__label">{{ k }}</label>
            <div class="row gap-2">
              <input :value="styleDraft[k]" class="input" @input="setStyle(k, ($event.target as HTMLInputElement).value)" />
              <button class="x" title="Remove" @click="b.removeStyle(node.id, k)">
                <PhIcon name="x" :size="14" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.props {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* ── Empty state ──────────────────────────────────────────────────────────── */
.props__empty {
  padding: var(--space-12) var(--space-6);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}
.props__empty-icon {
  color: var(--grey-300);
  display: grid;
  place-items: center;
}
.props__empty-title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-medium);
  color: var(--text-dim);
  margin: 0;
}
.props__empty-hint {
  font-size: var(--text-sm);
  color: var(--text-faint);
  line-height: var(--leading-relaxed);
  max-width: 200px;
}

/* ── Header ───────────────────────────────────────────────────────────────── */
.props__header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.props__node-tag {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-bold);
  color: var(--accent);
  background: var(--accent-soft);
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
}
.props__node-label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-body);
}

/* ── Groups ───────────────────────────────────────────────────────────────── */
.group {
  border-bottom: 1px solid var(--border);
}
.group__title {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-dim);
  transition: var(--transition);
}
.group__title:hover {
  color: var(--text-body);
  background: var(--panel-2);
}
.group__title--dim {
  color: var(--text-faint);
}
.caret {
  transition: transform var(--transition);
  flex-shrink: 0;
}
.caret--open {
  transform: rotate(90deg);
}

.group__body {
  padding: 0 var(--space-4) var(--space-4);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* ── Fields ───────────────────────────────────────────────────────────────── */
.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  flex: 1;
  min-width: 0;
}
.field__label {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--text-faint);
  text-transform: capitalize;
}
.field-row {
  display: flex;
  gap: var(--space-2);
}

/* ── Inputs ───────────────────────────────────────────────────────────────── */
.input {
  width: 100%;
  height: 32px;
  padding: 0 var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
  font-size: var(--text-sm);
  transition: var(--transition);
}
.input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-soft);
}
.input--area {
  height: auto;
  padding: var(--space-2) var(--space-3);
  resize: vertical;
  font-family: var(--font-mono);
  line-height: var(--leading-relaxed);
}

.range {
  width: 100%;
  accent-color: var(--accent);
}

/* ── Segmented controls ───────────────────────────────────────────────────── */
.seg {
  display: flex;
  background: var(--panel-2);
  border-radius: var(--radius);
  padding: 2px;
  gap: 2px;
}
.seg__btn {
  flex: 1;
  height: 28px;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--text-dim);
  transition: var(--transition);
}
.seg__btn:hover {
  color: var(--text-body);
}
.seg__btn--active {
  background: var(--panel);
  color: var(--accent);
  box-shadow: var(--shadow-xs);
}

/* ── Add / remove buttons ─────────────────────────────────────────────────── */
.add-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--accent);
  padding: var(--space-2);
  border-radius: var(--radius);
  border: 1px dashed var(--border-strong);
  transition: var(--transition);
}
.add-btn:hover {
  background: var(--accent-soft);
  border-color: var(--accent);
}

.x {
  width: 28px;
  height: 32px;
  border-radius: var(--radius);
  color: var(--text-faint);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  transition: var(--transition);
}
.x:hover {
  color: var(--danger);
  background: var(--danger-50);
}
</style>
