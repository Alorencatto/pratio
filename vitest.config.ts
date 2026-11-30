import path from "node:path"

import "dotenv/config"
import { defineConfig } from "vitest/config"

import { urlBancoDeTeste } from "./tests/banco-de-teste.ts"

const raiz = import.meta.dirname

export default defineConfig({
  resolve: { alias: { "@": path.resolve(raiz) } },
  test: {
    coverage: {
      provider: "v8",
      include: ["lib/domain/**", "lib/tenant/**", "lib/auth/**"],
      exclude: ["**/*.test.ts"],
    },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["lib/**/*.test.ts", "components/**/*.test.{ts,tsx}"],
        },
      },
      {
        // Integração e isolamento de tenant: usam o Postgres real (banco `pratio_test`).
        extends: true,
        test: {
          name: "integracao",
          environment: "node",
          include: ["tests/integracao/**/*.test.ts"],
          globalSetup: ["tests/integracao/global-setup.ts"],
          fileParallelism: false,
          testTimeout: 30_000,
          env: {
            DATABASE_URL: urlBancoDeTeste(),
            // Valores exclusivos de teste (não são segredos reais).
            JWT_SECRET: "segredo-de-teste-jwt-nao-usar-em-producao-0123456789",
            JWT_REFRESH_SECRET: "segredo-de-teste-refresh-nao-usar-em-producao-0123456789",
            APP_URL: "http://localhost:3000",
            NODE_ENV: "test",
          },
        },
      },
    ],
  },
})
