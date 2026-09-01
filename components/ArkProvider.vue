<script setup lang="ts">
// ── Ark UI app-level providers ────────────────────────────────────────────────
// Wraps the entire app with Ark UI's environment context so components can
// resolve getRootNode()/getDocument()/getWindow() correctly — especially for
// portal rendering and SSR hydration. LocaleProvider sets up collation + i18n.
//
// In a normal DOM environment this resolves to `document`/`window`. The
// EnvironmentProvider is what creates the full context object internally
// from the root node we pass it.

import { EnvironmentProvider } from '@ark-ui/vue/environment'
import { LocaleProvider } from '@ark-ui/vue/locale'
</script>

<template>
  <EnvironmentProvider :value="() => document">
    <LocaleProvider>
      <slot />
    </LocaleProvider>
  </EnvironmentProvider>
</template>
