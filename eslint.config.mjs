import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

/** Quem pode importar o client Prisma bruto (sem tenant). Ver lib/prisma.ts e seção 8.1. */
const ARQUIVOS_COM_PRISMA_BRUTO = [
  "lib/tenant/**",
  "lib/auth/**",
  "lib/services/plataforma/**",
  // Integrações de canal (webhook/polling) resolvem merchant → tenant antes do client com escopo.
  "lib/services/integracoes/**",
  "lib/integrations/**",
  "prisma/**",
  "tests/**",
  "**/*.test.ts",
  "**/*.test.tsx",
]

const ELEMENTOS_PROIBIDOS = ["a", "button", "input", "select", "textarea", "table", "div"].map(
  (element) => ({
    element,
    message: `Use o componente equivalente do Astryx (seção 21.4). <${element}> cru só com justificativa em comentário.`,
  }),
)

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      eqeqeq: ["error", "always"],
      "no-console": ["error", { allow: ["info", "warn"] }],
      "no-var": "error",
      "prefer-const": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      // Componentes ≤ 300 linhas (máximo 500), seção 22.1 regra 10.
      "max-lines": ["warn", { max: 300, skipBlankLines: true, skipComments: true }],
      // Seção 21.4: sem style inline e sem elementos crus que o Astryx já cobre.
      "react/forbid-dom-props": ["error", { forbid: ["style"] }],
      "react/forbid-elements": ["error", { forbid: ELEMENTOS_PROIBIDOS }],
      "no-restricted-syntax": [
        "error",
        {
          // Datas de calendário nunca passam por `new Date("YYYY-MM-DD")` (seção 21.8).
          selector: "NewExpression[callee.name='Date'][arguments.0.value=/^\\d{4}-\\d{2}-\\d{2}$/]",
          message:
            "Não use new Date('YYYY-MM-DD'): desloca o dia conforme o fuso. Use ISODateString e @date-fns/tz.",
        },
      ],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/prisma",
              message:
                "Use prismaDoTenant(tenantId) (lib/tenant). O client bruto só é permitido em lib/tenant, lib/auth, lib/services/plataforma, lib/services/integracoes e lib/integrations.",
            },
            { name: "@astryxdesign/core", message: "Importe cada componente do seu caminho: @astryxdesign/core/Button." },
            { name: "sonner", message: "Toasts: useToast do Astryx (seção 21.2)." },
          ],
          patterns: [
            { group: ["@radix-ui/*", "**/components/ui/*"], message: "Sem shadcn/Radix (seção 21.4)." },
          ],
        },
      ],
    },
  },
  {
    // Onde o client Prisma bruto é permitido.
    files: ARQUIVOS_COM_PRISMA_BRUTO,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "@astryxdesign/core", message: "Importe cada componente do seu caminho." },
            { name: "sonner", message: "Toasts: useToast do Astryx (seção 21.2)." },
          ],
        },
      ],
    },
  },
  {
    // Seed e testes podem registrar saída no console.
    files: ["prisma/**", "tests/**", "**/*.test.ts", "scripts/**"],
    rules: { "no-console": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Ferramentas de agente e artefatos gerados (não fazem parte do app).
    ".wolf/**",
    ".opencode/**",
    ".claude/**",
    ".codex/**",
    ".cursor/**",
    "lib/generated/**",
    // Saídas do compilador de temas Astryx.
    "src/themes/**/*.js",
    "src/themes/**/*.d.ts",
    "src/themes/**/*.doc.mjs",
    "themes/**/*.js",
    "themes/**/*.d.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
])

export default eslintConfig
