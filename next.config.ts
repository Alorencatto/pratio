import type { NextConfig } from "next"
// Sentry 11: `withSentryConfig` vive em "@sentry/nextjs/config" (docs/decisoes/0003).
import { withSentryConfig } from "@sentry/nextjs/config"

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Evita enviar todos os componentes client ao importar da raiz (seção 21.3).
  experimental: { optimizePackageImports: ["@astryxdesign/core"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Upload de source maps só quando SENTRY_AUTH_TOKEN existir (CI de release).
  silent: !process.env.CI,
  telemetry: false,
})
