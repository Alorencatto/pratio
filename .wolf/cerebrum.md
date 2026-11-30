---
description: learned preferences, project conventions, and Do-Not-Repeat rules
budget_tokens: 2000
---
# Cerebrum

> OpenWolf's learning memory. Updated automatically as the AI learns from interactions.
> Do not edit manually unless correcting an error.
> Last updated: 2026-11-30

## User Preferences

<!-- How the user likes things done. Code style, tools, patterns, communication. -->

## Key Learnings

- **Project:** pratio
- Responder sempre em português. Fonte de verdade: `docs/produto-saas.md` (seção 22 = guia de execução).
- UI só com Astryx (ESLint barra tags cruas e `style` em DOM). Dinheiro em centavos; datas `@db.Date`.
- Dados de negócio só via `prismaDoTenant`; model novo com `tenantId` entra em `MODELOS_COM_TENANT`.
- Divergências do documento vão para `docs/decisoes/` antes de seguir.
- E2E: Astryx duplica texto em região aria-live e no dialog mobile; use `exact: true` e roles específicas. No celular o menu do usuário é uma folha (itens `button`, não `menuitem`).

## Do-Not-Repeat

<!-- Mistakes made and corrected. Each entry prevents the same mistake recurring. -->
<!-- Format: [YYYY-MM-DD] Description of what went wrong and what to do instead. -->
- [2026-11-30] `Theme` do Astryx só grava `data-astryx-theme` após hidratar; ponha o atributo no `<html>` no SSR.
- [2026-11-30] `export` de função auxiliar dentro de `route.ts` é inválido no Next; mova para `lib/`.
- [2026-11-30] Após remover rotas, apague `.next` antes do `tsc` (tipos obsoletos). Rode `next start` em Shell separado (background).
- [2026-11-30] `aplicarTenant` não pode sobrescrever `tenantId` informado em silêncio; lança "divergente".

## Decision Log

<!-- Significant technical decisions with rationale. Why X was chosen over Y. -->
- [2026-11-30] ADRs 0001-0005 em `docs/decisoes/` (bootstrap, Prisma 7, Sentry 11, auth S0, isolamento de tenant).
