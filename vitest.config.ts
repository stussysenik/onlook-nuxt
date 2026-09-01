import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  resolve: {
    alias: {
      '~': fileURLToPath(new URL('./', import.meta.url)),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    globals: true,
    // UI tests run separately via their own config (see tests/ui/vitest.config.ts)
    exclude: ['tests/ui/**', 'node_modules/**'],
  },
})
