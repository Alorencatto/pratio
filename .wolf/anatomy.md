# anatomy.md

> Auto-maintained by OpenWolf. Last scanned: 2026-11-30T12:23:28.096Z
> Files: 46 tracked | Anatomy hits: 0 | Misses: 0

> Project structure index. Auto-maintained by OpenWolf hooks and daemon.
> Run `openwolf scan` to generate, or wait for the first Claude Code session.
> Status: Pending initial scan

## ./

- `AGENTS.md` — OpenWolf (~1953 tok)
- `CLAUDE.md` — OpenWolf (~1029 tok)
- `docker-compose.yml` — Docker Compose services (~196 tok)
- `eslint.config.mjs` — Quem pode importar o client Prisma bruto (sem tenant). Ver lib/prisma.ts e seção 8.1. (~994 tok)
- `GEMINI.md` — OpenWolf (~75 tok)
- `instrumentation-client.ts` — Exports onRouterTransitionStart (~79 tok)
- `instrumentation.ts` — Exports register, onRequestError (~114 tok)
- `next.config.ts` — Sentry 11: `withSentryConfig` vive em "@sentry/nextjs/config" (docs/decisoes/0003). (~229 tok)
- `playwright.config.ts` — E2E roda contra o banco de testes (`pratio_test`), nunca contra o de desenvolvimento. (~406 tok)
- `pnpm-workspace.yaml` (~91 tok)
- `prisma.config.ts` — Divergência registrada em docs/decisoes/0002: `env("DATABASE_URL")` lança erro quando a (~177 tok)
- `providers.tsx` — Providers (~238 tok)
- `README.md` — Project documentation (~248 tok)
- `sentry.edge.config.ts` (~54 tok)
- `sentry.server.config.ts` — Sem DSN (desenvolvimento local, CI), o SDK fica inerte. (~71 tok)
- `vitest.config.ts` — URL do banco de testes: mesmo servidor do DATABASE_URL, banco `pratio_test`. (~504 tok)

## .github/workflows/

- `ci.yml` — CI: CI (~772 tok)

## app/

- `global-error.tsx` — GlobalError (~222 tok)
- `globals.css` — Styles: 7 rules (~194 tok)
- `layout.tsx` — Deve ser o primeiro import: declara a ordem das camadas CSS (seção 21.3). (~154 tok)
- `page.tsx` — Page (~70 tok)

## app/(app)/configuracoes/

- `page.tsx` — RF-004 e RF-005: configuração do negócio e módulos. Só o Dono edita; os demais veem os campos bloque (~545 tok)

## app/(app)/onboarding/

- `page.tsx` — RF-003: onboarding do negócio. Os dados vêm da sessão; o layout do app já mostra o shell. (~317 tok)

## app/(plataforma)/admin/

- `layout.tsx` — A autorização lê a sessão e pode redirecionar (não superAdmin -> /hoje). Essa rota não tem (~206 tok)

## app/api/health/

- `route.ts` — Next.js API route: GET (~116 tok)

## components/configuracoes/

- `secoes.tsx` — Dados do negócio: nome, endereço e tipo são somente leitura aqui (mudam só no onboarding). (~2026 tok)

## docs/

- `produto-saas.md` — Pratio — SaaS para Produtores Independentes de Alimentos (Documento de Produto e Arquitetura) (~39599 tok)
- `rastreabilidade.md` — Rastreabilidade `RF-xxx → arquivos → testes` (~61 tok)

## docs/decisoes/

- `0006-s1-onboarding-configuracoes.md` — 0006 — S1: onboarding, configurações e módulos (RF-003 a RF-005) (~862 tok)
- `astryx-spike.md` — Spike técnico do design system Astryx (seção 21.10) (~1931 tok)
- `README.md` — Project documentation (~343 tok)

## lib/

- `prisma.ts` — Client Prisma BRUTO (sem isolamento de tenant). (~274 tok)

## lib/config/

- `modelos-mensagem.ts` — Modelos padrão de mensagem por evento (seção 9.5). São copiados para o tenant (~416 tok)
- `planos.test.ts` — Declares codigos (~226 tok)
- `planos.ts` — Valor em centavos. HIPÓTESE (seção 13, D3): validar com produtores reais na Fase 0. (~337 tok)

## lib/domain/

- `slug.ts` — Rotas e nomes que não podem virar slug de tenant (seção 7.4). (~498 tok)

## lib/observabilidade/

- `sentry-opcoes.ts` — Opções comuns do Sentry (cliente, servidor e edge). (~149 tok)

## lib/services/plataforma/

- `autenticacao.ts` — RF-002: login. Mesma resposta e mesmo custo de tempo para e-mail inexistente, senha errada ou conta  (~1178 tok)
- `saude.ts` — Verifica as dependências críticas. Usado por `GET /api/health` (healthcheck do deploy). (~157 tok)

## prisma/

- `seed.ts` — Planos (seção 13). Idempotente: pode ser executado várias vezes. (~310 tok)

## tests/

- `banco-de-teste.ts` — URL do banco de testes: mesmo servidor do DATABASE_URL, banco `pratio_test`. (~422 tok)
- `preparar-banco-de-teste.ts` (~88 tok)

## tests/e2e/

- `negocio.spec.ts` — Abre uma seção de Configurações. No celular a seção fica atrás do menu: o botão "Voltar" leva ao men (~1087 tok)

## tests/integracao/

- `global-setup.ts` — Roda uma vez antes de toda a suíte de integração (DATABASE_URL já aponta para o banco de testes). (~110 tok)
- `insumos.test.ts` — RF-101 a RF-104 e RF-110: insumos, categorias e preço em lote, com isolamento de tenant. (~3061 tok)
- `negocio.test.ts` — RF-003, RF-004 e RF-005: onboarding, configuração do negócio e módulos. (~2427 tok)
