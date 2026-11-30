---
description: session handoff, regenerate with /handoff when a quest finishes
budget_tokens: 1000
---
# STATUS — pratio

> Read this FIRST when starting a session. Last updated: 2026-11-30

## Done

- **Sprint 0 (passos 1-10) e fatia S0 concluídas**, commit `fc21cc3`.
- **S1 implementada (RF-003 parcial, RF-004, RF-005)** e fechadas as pendências da S0 (seed de modelos de mensagem, banner "Reenviar e-mail" via E2E, seção 19, rastreabilidade).
- Validação local: lint, typecheck, 514 unit, 29 integração/isolamento, build sem avisos, E2E 34 (desktop + Pixel 7).
- ADRs 0001-0006 em `docs/decisoes/`. `docs/rastreabilidade.md` com RF-001, RF-002, RF-003, RF-004, RF-005, RF-010.

## Next phase

**Goal:** fechar a S1 (commit) e levar as perguntas da ADR 0006 ao dono do produto antes da S2.

### Open decisions (levar ao dono do produto)
- ADR 0006: onboarding parcial (D19); marca via AuditLog (D18); slug somente leitura depois de publicado (D20); categorias padrão (D21); desligar módulo só esconde a tela; logo fora da S1 (D22).
- Valores dos planos (D3); meta de bundle da vitrine (linha de base 331 KB vs 200 KB).
- Cadastro self-service vs convite; login sem e-mail verificado; manter Cache Components; `nodemailer` fora da lista; Turbopack-only.
- Android de entrada e Safari 17 reais não verificados; impersonação auditada do RF-010 não implementada.
- Repositório sem remote: CI só validado localmente.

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
