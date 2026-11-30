# 0001 — Bootstrap do projeto e divergências de ambiente

- Status: aceita (itens marcados "pendente" aguardam o dono do produto)
- Data: 2026-11-30
- Contexto: a seção 22.3 descreve o bootstrap com versões e comandos de uma data anterior. Ao executar os passos 1 a 8 a realidade divergiu em alguns pontos.
- Decisão e divergências:
  - **Versões reais** (fixadas sem `^`): Node 26, pnpm 11, Next.js 16.4.6, React 19.3.0, Tailwind 4.3.3, Prisma 7.10.1, Sentry 11.20.0, Astryx 0.7.17, Vitest 5, Playwright 1.65.
  - **Turbopack é o único bundler suportado.** O Tailwind entra por `@tailwindcss/turbopack` (regra em `next.config.ts`), não por PostCSS. O build sem Turbopack não foi validado (ver spike, D-C).
  - **Cache Components e partial prefetching ligados** (`cacheComponents`, `partialPrefetching`). Páginas que leem cookies ficam como Partial Prerender; o shell é estático. Pendente: confirmar com o dono do produto que queremos esse modo.
  - **`proxy.ts` no lugar de `middleware.ts`** (convenção do Next 16). Tipos de rota e de `LayoutProps` vêm de `next typegen`, por isso `pnpm typecheck` é `next typegen && tsc --noEmit`.
  - **pnpm 11 bloqueia scripts de instalação** por padrão: `pnpm-workspace.yaml` lista em `allowBuilds` só o que precisa rodar (`prisma`, `@prisma/engines`, `esbuild`). Os pacotes `@astryxdesign/*` ficam fora da quarentena de versão recente (`minimumReleaseAgeExclude`) porque precisam ser da mesma release.
  - **`nodemailer` foi adicionado** (fora da lista do documento) para o envio de e-mail transacional. Em desenvolvimento e testes o destino é o Mailpit (Docker Compose); em produção, SMTP ou `RESEND_API_KEY`. Pendente: confirmar.
  - **Docker Compose** sobe Postgres 16 e Mailpit. Os testes usam um banco separado, `pratio_test`, preparado por `tests/preparar-banco-de-teste.ts`; a ferramenta recusa rodar migrações em banco cujo nome não seja de teste.
  - **CI** (`.github/workflows/ci.yml`) roda lint, typecheck, testes unitários, isolamento e E2E. O repositório ainda não tem remote nem commits, então o CI foi validado apenas rodando localmente os mesmos comandos.
- Consequências: quem clonar precisa de Node 26, pnpm 11 e Docker. Reverter qualquer versão exige reabrir o spike do Astryx.
