---
description: session handoff, regenerate with /handoff when a quest finishes
budget_tokens: 1000
---
# STATUS — pratio

> Read this FIRST when starting a session. Last updated: 2026-11-30

## Done

- **Sprint 0 (passos 1-10) e fatia S0 concluídas.** lint, typecheck, 464 testes unit, 21 de isolamento/auth (integração) e 24 E2E (desktop + Pixel 7) verdes; `pnpm build` ok.
- Spike do Astryx: `docs/decisoes/astryx-spike.md`. ADRs 0001-0005 em `docs/decisoes/`. `docs/rastreabilidade.md` preenchida.
- Auth (RF-001/002), tenant + extension + teste de vazamento, `AppShell` com navegação, `/admin` mínimo (RF-010: só listagem).

## Next phase

**Goal:** S1 (seção 22.5 de `docs/produto-saas.md`) — só após o dono do produto responder às perguntas abertas.

### Open decisions (levar ao dono do produto)
- Valores dos planos (D3); meta de bundle da vitrine (linha de base 331 KB vs 200 KB).
- Cadastro self-service vs convite; login sem e-mail verificado; manter Cache Components; `nodemailer` fora da lista; Turbopack-only.
- Android de entrada e Safari 17 reais não verificados; impersonação auditada do RF-010 não implementada.
- Repositório sem commits e sem remote: CI só validado localmente.

## Active architecture

- Next 16.4 (Turbopack, Cache Components, `proxy.ts`), React 19.3, Astryx 0.7.17, Prisma 7.10 (adapter-pg, client em `lib/generated/prisma`), Postgres 16 + Mailpit (Docker Compose).
- Dados de negócio só via `prismaDoTenant(tenantId)`; client bruto restrito por ESLint.
- Auth: jose HS256, access 15 min + refresh rotativo em cookies httpOnly; CSRF por Origin.

## Useful commands

```bash
docker compose up -d
pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:isolamento
pnpm exec tsx tests/preparar-banco-de-teste.ts && pnpm build && pnpm test:e2e
pnpm db:seed   # admin@/ana@/bruno@pratio.local, senha pratio-dev-123
```
