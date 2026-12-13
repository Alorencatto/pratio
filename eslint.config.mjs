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

// Cada onda remove da lista as rotas e os módulos que migrou.
const LEGADO_ASTRYX = [
  "app/(app)/agenda/**",
  "app/(app)/assinatura/**",
  "app/(app)/cardapios/**",
  "app/(app)/clientes/**",
  "app/(app)/configuracoes/**",
  "app/(app)/entregas/**",
  "app/(app)/equipe/**",
  "app/(app)/error.tsx",
  "app/(app)/estoque/**",
  "app/(app)/financeiro/**",
  "app/(app)/fornecedores/**",
  "app/(app)/hoje/**",
  "app/(app)/insumos/**",
  "app/(app)/layout.tsx",
  "app/(app)/listas-compras/**",
  "app/(app)/onboarding/**",
  "app/(app)/pacotes/**",
  "app/(app)/pedidos/**",
  "app/(app)/producao/**",
  "app/(app)/produtos/**",
  "app/(app)/receitas/**",
  "app/(app)/recorrencias/**",
  "app/(autenticacao)/cadastro/**",
  "app/(autenticacao)/convites/**",
  "app/(autenticacao)/esqueci-senha/**",
  "app/(autenticacao)/login/**",
  "app/(autenticacao)/redefinir-senha/**",
  "app/(autenticacao)/verificar-email/**",
  "app/(folha)/layout.tsx",
  "app/(folha)/producao/**",
  "app/(plataforma)/admin/**",
  "app/amostra-design/astryx/**",
  "app/global-error.tsx",
  "app/layout.tsx",
  "app/not-found.tsx",
  "app/privacidade/**",
  "app/termos/**",
  "astryx-themes.ts",
  "components/agenda/**",
  "components/assinatura/**",
  "components/auth/**",
  "components/cardapios/**",
  "components/clientes/**",
  "components/comuns/**",
  "components/configuracoes/**",
  "components/entregas/**",
  "components/equipe/**",
  "components/estoque/**",
  "components/financeiro/**",
  "components/fornecedores/**",
  "components/hoje/**",
  "components/insumos/**",
  "components/listas-compras/**",
  "components/marca/**",
  "components/nutricao/**",
  "components/onboarding/**",
  "components/pacotes/**",
  "components/pedidos/**",
  "components/plataforma/**",
  "components/producao/**",
  "components/produtos/**",
  "components/receitas/**",
  "components/recorrencias/**",
  "components/shell/**",
  "next.config.ts",
  "providers.tsx",
  "src/themes/**",
  "themes/**",
]

const FONTES = ["**/*.{js,jsx,mjs,ts,tsx}"]
const KIT = ["components/ui/**"]
const PRISMA_BRUTO = {
  group: ["@/lib/prisma", "**/lib/prisma", "**/lib/prisma.*"],
  message: "Use prismaDoTenant(tenantId) em lib/tenant.",
}
const PRIMITIVOS = {
  group: ["@base-ui/react", "@base-ui/react/**", "sonner", "cmdk", "react-day-picker"],
  message: "Importe o componente equivalente em components/ui.",
}
const ASTRYX = {
  group: ["@astryxdesign/*", "@astryxdesign/**", "@/astryx-themes", "**/astryx-themes"],
  message: "Use o kit em components/ui nas rotas migradas.",
}
const UI_NOVA = {
  regex: "(?:^|/)components/(?:ui|comuns-v2)(?:/|$)|^\\.{1,2}/(?:ui|comuns-v2)(?:/|$)",
  message: "Migre a rota inteira antes de importar o kit novo.",
}

// Componha todas as restrições em cada combinação: o flat config substitui a regra.
function fronteira(files, ignores, ...patterns) {
  return { files, ignores, rules: {
    "no-restricted-imports": ["error", { patterns }],
  } }
}

const FRONTEIRAS = [
  fronteira(FONTES, [...LEGADO_ASTRYX, ...KIT, ...ARQUIVOS_COM_PRISMA_BRUTO], ASTRYX, PRIMITIVOS, PRISMA_BRUTO),
  fronteira(LEGADO_ASTRYX, ARQUIVOS_COM_PRISMA_BRUTO, UI_NOVA, PRIMITIVOS, PRISMA_BRUTO),
  fronteira(ARQUIVOS_COM_PRISMA_BRUTO, [...LEGADO_ASTRYX, ...KIT], ASTRYX, PRIMITIVOS),
  fronteira(LEGADO_ASTRYX.flatMap((legado) => ARQUIVOS_COM_PRISMA_BRUTO.map((prisma) => [legado, prisma])), [], UI_NOVA, PRIMITIVOS),
  fronteira(KIT, ARQUIVOS_COM_PRISMA_BRUTO, ASTRYX, PRISMA_BRUTO),
  fronteira(KIT.flatMap((kit) => ARQUIVOS_COM_PRISMA_BRUTO.map((prisma) => [kit, prisma])), [], ASTRYX),
]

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
      // Seção 21.4: sem style inline.
      "react/forbid-dom-props": ["error", { forbid: ["style"] }],
      "no-restricted-syntax": [
        "error",
        {
          // Datas de calendário nunca passam por `new Date("YYYY-MM-DD")` (seção 21.8).
          selector: "NewExpression[callee.name='Date'][arguments.0.value=/^\\d{4}-\\d{2}-\\d{2}$/]",
          message:
            "Não use new Date('YYYY-MM-DD'): desloca o dia conforme o fuso. Use ISODateString e @date-fns/tz.",
        },
        {
          selector: 'JSXAttribute[name.name="className"] Literal[value=/\\[[^\\]]*(?:#[0-9a-fA-F]{3,8}|[0-9]px)\\]/]',
          message: "Use utilitários de cor e de medida vinculados aos tokens do Pratio.",
        },
      ],
    },
  },
  ...FRONTEIRAS,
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
