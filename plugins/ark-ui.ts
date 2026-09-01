// ── Ark UI provider setup ────────────────────────────────────────────────────
// Registers environment + locale providers so Ark UI components work correctly
// in Nuxt (SSR-safe). This plugin runs once on app boot.
//
// We selectively import only the providers + components we use to keep the
// bundle lean. Every Ark UI component below is tree-shaken unless referenced.

import { defineNuxtPlugin } from '#app'

export default defineNuxtPlugin(() => {
  // Providers are injected at the app root via a wrapper component below.
  // No-op here — the providers live in app.vue's <ArkProvider> wrapper.
})
