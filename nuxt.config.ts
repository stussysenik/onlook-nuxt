export default defineNuxtConfig({
  compatibilityDate: '2025-08-01',
  future: { compatibilityVersion: 4 },

  devtools: { enabled: true },

  // Nuxt 4.5 + @nuxt/kit emits `libReplacement` in the generated tsconfig.
  // That option only exists in TS 5.8+, but we ship TS 5.7, so the compiler
  // rejects it as unknown. Strip it after every prepare — this keeps
  // `nuxt typecheck` green without manual patching or pinning TS.
  hooks: {
    'prepare:types'(options) {
      if (options.tsConfig?.compilerOptions) {
        delete options.tsConfig.compilerOptions.libReplacement
      }
    },
  },

  // Lean: ship only what the builder needs.
  modules: [],

  plugins: ['~/plugins/ark-ui.ts'],

  css: ['~/assets/css/main.css'],

  // The builder is a client-heavy SPA; keep SSR for shell only.
  routeRules: {
    '/': { ssr: true },
  },

  app: {
    head: {
      title: 'Onlook — Visual Builder',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
    },
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },

  nitro: {
    // Keep the bundle lean — no experimental features needed for MVP.
    experimental: {},
  },
})
