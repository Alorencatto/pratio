import "dotenv/config"
import { defineConfig, devices } from "@playwright/test"

import { urlBancoDeTeste } from "./tests/banco-de-teste"

const PORTA = 3200
const urlBase = `http://localhost:${PORTA}`

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: urlBase, locale: "pt-BR", timezoneId: "America/Sao_Paulo", trace: "retain-on-failure" },
  // Seção 22.7: E2E em viewport mobile e desktop.
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // Requer `pnpm build` prévio (o CI faz o build antes).
    command: `pnpm exec next start --port ${PORTA}`,
    url: `${urlBase}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      DATABASE_URL: urlBancoDeTeste(),
      APP_URL: urlBase,
      SMTP_HOST: "localhost",
      SMTP_PORT: "1025",
      // Os E2E cadastram dezenas de contas do mesmo IP: amplia os limites (nunca definir em produção).
      RATE_LIMIT_MULTIPLICADOR: "100",
    },
  },
})
