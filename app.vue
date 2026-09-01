<script setup lang="ts">
// Root shell — the entire app is the builder. ArkProvider wraps everything so
// all Ark UI components (Dialog, ColorPicker, Select…) work SSR-safe.
</script>

<template>
  <ArkProvider>
    <NuxtPage />
  </ArkProvider>
</template>
