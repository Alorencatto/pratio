# UX mobile — Onda 3: telemetria do funil (esqueleto)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. **Este é um esqueleto:** expanda com superpowers:writing-plans antes de executar.

**Goal:** Medir as métricas da seção 17 (ativação de pelo menos 60%, no máximo 30 min até o 1º cardápio, retenção W4 de pelo menos 40%) com eventos próprios, sem dados pessoais.

**Architecture:**
- Tabela `EventoProduto` (`id`, `tenantId`, `nome`, `propriedades Json`, `createdAt`), sempre via `prismaDoTenant`.
- `registrarEvento(tenantId, nome, props)` é chamado nos services, depois do commit da transação.
- Web Vitals vão para o Sentry.
- O funil aparece no backoffice.

**Tech Stack:** Prisma 7 (migration), Next.js `useReportWebVitals`, `@sentry/nextjs`.

## Tarefas

- [ ] **3.1 Modelo e service (seção 17, isolamento 8.1).** Migration `EventoProduto` e `lib/services/eventos.ts` com um tipo união para os nomes. Teste: `pnpm test:isolamento` (o tenant A não lê eventos do B) e o guardião de schema.
- [ ] **3.2 Eventos de ativação (RF-001, RF-003, RF-203, RF-302).** `cadastro`, `onboarding_passo` (passo 1 e 2), `produto_criado`, `cardapio_publicado`. Teste: integração por service.
- [ ] **3.3 Eventos de receita (RF-401, RF-304, RF-404, RF-503).** `pedido_criado` (com a origem manual ou vitrine), `pedido_pago`, `lista_compras_gerada` (entra junto com a S6). Teste: integração.
- [ ] **3.4 Web Vitals (seção 12).** `app/web-vitals.tsx` com `useReportWebVitals` que envia LCP, INP e CLS ao Sentry com a tag da rota. Teste: unidade do mapeamento.
- [ ] **3.5 Funil no backoffice (RF-010).** `/admin/funil` com as taxas por coorte semanal (cadastro → onboarding → produto → cardápio → 1º pedido em 7 dias) e a mediana do tempo até o 1º cardápio. Teste: integração com dados semeados.

**Fechamento:** nova linha "Seção 17 — telemetria" em `docs/rastreabilidade.md`.
