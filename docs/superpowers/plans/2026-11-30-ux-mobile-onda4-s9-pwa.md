# UX mobile — Onda 4: PWA e endurecimento (esqueleto, S9)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. **Este é um esqueleto:** expanda com superpowers:writing-plans antes de executar.

**Goal:** App instalável (D11), envio confiável de e-mails e avisos, limites que funcionam com várias instâncias, e uma vitrine rápida sob carga.

**Architecture:**
- Fila pg-boss no mesmo Postgres.
- Rate limit em tabela, com janela deslizante por chave.
- Cache da vitrine com `"use cache"` e `cacheTag("vitrine:" + tenantId)`, invalidado na publicação.
- Manifest e service worker de shell, sem cache de dados de tenant.

**Tech Stack:** pg-boss, Next.js Cache Components (`cacheTag` e `revalidateTag`), `app/manifest.ts`, Serwist ou um service worker próprio mínimo, Prettier.

## Tarefas

- [ ] **4.1 PWA (D11, seção 21).** `app/manifest.ts` (nome "Pratio", cores do tema, `display: standalone`), ícones em `public/icons/` no lugar dos SVGs padrão do Next, e um service worker que guarda só o shell e a página offline. Teste: E2E confere o manifest e o Lighthouse PWA no CI.
- [ ] **4.2 Fila de e-mails e avisos (RF-001, RF-406).** `lib/integrations/fila.ts` (pg-boss); o `after()` da Onda 0 e o aviso da Onda 2 passam a enfileirar, com retry exponencial. Teste: integração com o worker em processo.
- [ ] **4.3 Rate limit no Postgres (seção 9).** `lib/auth/rate-limit.ts` ganha um backend `RateLimitJanela`; o checkout público passa a ter chave por slug e telefone, além do IP. Teste: integração com duas "instâncias" (dois clientes Prisma).
- [ ] **4.4 Cache da vitrine (RF-302, seção 12).** `"use cache"` em `obterVitrinePublica`, com `cacheTag` e `revalidateTag` em publicar, despublicar e editar o cardápio. Teste: integração e E2E de publicação refletida.
- [ ] **4.5 Crons (RF-310, seção 22.5).** Rotas `app/api/cron/*` protegidas por `CRON_SECRET` (fechamento de cardápio e lembrete de trial). Teste: integração 401 sem o segredo.
- [ ] **4.6 Prettier e linhas densas (AGENTS.md).** `.prettierrc` com `printWidth: 120`, formatação dos arquivos com mais de 200 caracteres por linha (`formulario-pedido.tsx` e os outros) e checagem no CI. Teste: `pnpm lint` e `pnpm format:check`.
- [ ] **4.7 E2E da jornada mobile (seção 22.7).** Um único `jornada.spec.ts` no projeto `mobile`: cadastro → onboarding → insumo → produto → cardápio → vitrine → checkout → Pix → pedido no kanban → entregue, com o tempo total registrado. Teste: o próprio spec.

**Fechamento:** linhas da S9 em `docs/rastreabilidade.md`.
