<script setup lang="ts">
// ── Ark UI Color Picker ──────────────────────────────────────────────────────
// Full-featured color input backed by Ark UI's ColorPicker. Used in the
// PropsPanel for background, color, borderColor, etc. Phosphor icons for
// the eye-dropper trigger.

import { ref, computed, watch } from 'vue'
import {
  ColorPickerRoot,
  ColorPickerControl,
  ColorPickerTrigger,
  ColorPickerPositioner,
  ColorPickerContent,
  ColorPickerArea,
  ColorPickerAreaBackground,
  ColorPickerAreaThumb,
  ColorPickerChannelSlider,
  ColorPickerChannelSliderTrack,
  ColorPickerChannelSliderThumb,
  ColorPickerChannelInput,
  ColorPickerFormatTrigger,
  ColorPickerFormatSelect,
  ColorPickerEyeDropperTrigger,
  ColorPickerTransparencyGrid,
  parseColor,
} from '@ark-ui/vue'
import PhIcon from '~/components/PhIcon.vue'

const props = defineProps<{
  modelValue: string
  label?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const parsed = ref(parseColor(props.modelValue || '#000000'))

watch(
  () => props.modelValue,
  (v) => {
    parsed.value = parseColor(v || '#000000')
  },
)

function onValueChange(details: { value: { toString(format: string): string } }) {
  const hex = details.value.toString('hex')
  emit('update:modelValue', hex)
  parsed.value = details.value
}

const swatchBg = computed(() => props.modelValue || 'transparent')
const formats = ['hex', 'rgb', 'hsl'] as const
</script>

<template>
  <ColorPickerRoot
    :model-value="parsed"
    @value-change="onValueChange"
    :close-on-select="false"
    class="cp"
  >
    <ColorPickerControl class="cp__control">
      <ColorPickerTrigger class="cp__trigger">
        <span class="cp__swatch" :style="{ background: swatchBg }" />
      </ColorPickerTrigger>
      <ColorPickerChannelInput channel="hex" class="cp__input" />
    </ColorPickerControl>

    <ColorPickerPositioner class="cp__positioner">
      <ColorPickerContent class="cp__content">
        <ColorPickerArea class="cp__area">
          <ColorPickerAreaBackground class="cp__area-bg">
            <ColorPickerTransparencyGrid class="cp__grid" />
          </ColorPickerAreaBackground>
          <ColorPickerAreaThumb class="cp__area-thumb" />
        </ColorPickerArea>

        <div class="cp__sliders">
          <ColorPickerChannelSlider channel="hue" class="cp__slider">
            <ColorPickerChannelSliderTrack class="cp__slider-track cp__slider-track--hue" />
            <ColorPickerChannelSliderThumb class="cp__slider-thumb" />
          </ColorPickerChannelSlider>

          <ColorPickerChannelSlider channel="alpha" class="cp__slider">
            <ColorPickerChannelSliderTrack class="cp__slider-track cp__slider-track--alpha">
              <ColorPickerTransparencyGrid class="cp__grid cp__grid--sm" />
            </ColorPickerChannelSliderTrack>
            <ColorPickerChannelSliderThumb class="cp__slider-thumb" />
          </ColorPickerChannelSlider>
        </div>

        <div class="cp__inputs">
          <ColorPickerFormatTrigger class="cp__fmt-btn">
            <ColorPickerFormatSelect class="cp__fmt-select">
              <option v-for="f in formats" :key="f" :value="f">{{ f.toUpperCase() }}</option>
            </ColorPickerFormatSelect>
          </ColorPickerFormatTrigger>
          <ColorPickerChannelInput channel="hex" class="cp__input cp__input--wide" />
        </div>

        <ColorPickerEyeDropperTrigger class="cp__dropper">
          <PhIcon name="eyedropper" :size="12" />
          Pick
        </ColorPickerEyeDropperTrigger>
      </ColorPickerContent>
    </ColorPickerPositioner>
  </ColorPickerRoot>
</template>

<style scoped>
.cp {
  position: relative;
  width: 100%;
}

.cp__control {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.cp__trigger {
  width: 32px;
  height: 32px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 0;
  cursor: pointer;
  flex-shrink: 0;
  background: none;
  overflow: hidden;
}
.cp__trigger:hover {
  border-color: var(--border-strong);
}
.cp__trigger:focus-visible {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-soft);
}

.cp__swatch {
  display: block;
  width: 100%;
  height: 100%;
  background-image:
    linear-gradient(45deg, #ccc 25%, transparent 25%),
    linear-gradient(-45deg, #ccc 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #ccc 75%),
    linear-gradient(-45deg, transparent 75%, #ccc 75%);
  background-size: 8px 8px;
  background-position: 0 0, 0 4px, 4px -4px, -4px 0;
}

.cp__input {
  flex: 1;
  height: 32px;
  padding: 0 var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
  font-size: var(--text-sm);
  font-family: var(--font-mono);
  transition: var(--transition);
}
.cp__input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-soft);
}
.cp__input--wide {
  font-size: var(--text-xs);
}

.cp__positioner {
  z-index: 200;
  position: relative;
}

.cp__content {
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  padding: var(--space-4);
  width: 240px;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  animation: cp-pop 0.15s var(--ease-out);
}
@keyframes cp-pop {
  from { transform: scale(0.95); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.cp__area {
  width: 100%;
  height: 140px;
  border-radius: var(--radius);
  overflow: hidden;
  position: relative;
  cursor: crosshair;
}
.cp__area-bg {
  width: 100%;
  height: 100%;
}
.cp__grid {
  position: absolute;
  inset: 0;
}
.cp__grid--sm {
  border-radius: 3px;
}
.cp__area-thumb {
  width: 14px;
  height: 14px;
  background: #fff;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: var(--shadow-sm);
  transform: translate(-50%, -50%);
}

.cp__sliders {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.cp__slider {
  width: 100%;
  height: 10px;
  border-radius: 5px;
  position: relative;
  cursor: pointer;
}
.cp__slider-track {
  width: 100%;
  height: 100%;
  border-radius: 5px;
}
.cp__slider-track--hue {
  background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
}
.cp__slider-track--alpha {
  background-image:
    linear-gradient(45deg, #ccc 25%, transparent 25%),
    linear-gradient(-45deg, #ccc 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #ccc 75%),
    linear-gradient(-45deg, transparent 75%, #ccc 75%);
  background-size: 8px 8px;
  background-position: 0 0, 0 4px, 4px -4px, -4px 0;
}
.cp__slider-thumb {
  width: 14px;
  height: 14px;
  background: #fff;
  border: 2px solid #fff;
  border-radius: 50%;
  box-shadow: var(--shadow-sm);
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
}

.cp__inputs {
  display: flex;
  gap: var(--space-2);
  align-items: center;
}
.cp__fmt-btn {
  height: 28px;
  padding: 0 var(--space-2);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--text-dim);
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  align-items: center;
}
.cp__fmt-btn:hover {
  border-color: var(--border-strong);
  color: var(--text-body);
}
.cp__fmt-select {
  appearance: none;
  background: none;
  border: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  padding-right: var(--space-1);
}
.cp__fmt-select:focus {
  outline: none;
}

.cp__dropper {
  height: 28px;
  padding: 0 var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
  font-size: var(--text-sm);
  color: var(--text-dim);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: var(--space-1);
  transition: var(--transition);
}
.cp__dropper:hover {
  border-color: var(--border-strong);
  color: var(--text-body);
}
</style>
