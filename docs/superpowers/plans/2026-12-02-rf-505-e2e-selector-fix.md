# RF-505 E2E Selector Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Corrigir a asserção E2E mobile de RF-505/803 que falha por encontrar um elemento oculto duplicado, sem alterar o comportamento de produção.

**Architecture:** O ajuste ficará restrito ao teste Playwright existente. A asserção será escopada ao conteúdo principal visível (`#astryx-app-shell-main`), preservando as verificações seguintes de baixa de estoque e movimentação.

**Tech Stack:** Next.js 16, Playwright, pnpm, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-02-revisao-entregas-prs-64-66-design.md`

## Global Constraints

- Não alterar serviços, schema, migrações ou regras de negócio das issues #14, #38, #42 e #44.
- Não reimplementar funcionalidades existentes.
- Toda validação deve preservar os critérios RF-505/803: ordem concluída, baixa de insumos e histórico de movimentação.
- Não encerrar issues nem modificar o estado dos PRs.

## Review Focus

- Elemento duplicado oculto: a asserção deve resolver somente o texto visível dentro do conteúdo principal.
- Viewport mobile: o teste deve passar no projeto `mobile`.
- Regressão desktop: a mesma asserção deve continuar passando no projeto `desktop`.
- Estado operacional: `Concluída` deve continuar visível antes do reload.
- Efeito financeiro/estoque: `Saldo: 2.000 g` e a célula `Produção` devem continuar visíveis depois da conclusão.

### Task 1: Escopar a asserção de produção concluída

**Files:**
- Modify: `tests/e2e/producao.spec.ts:216`
- Test: `tests/e2e/producao.spec.ts` — `RF-505/803: conclui ordem do dia e exibe a baixa no estoque`

**Interfaces:**
- Consumes: DOM renderizado pela rota `/producao` após `page.reload()`.
- Produces: asserção Playwright que localiza exatamente `2 produzida(s)` dentro de `#astryx-app-shell-main`, sem API ou alteração de produção.

- [ ] **Step 1: Reproduzir a falha atual no projeto mobile**

Run:

```bash
pnpm exec playwright test tests/e2e/producao.spec.ts --project=mobile --grep "RF-505/803" --workers=1
```

Expected before the change: failure at line 216 with strict-mode ambiguity caused by a hidden duplicate; the page snapshot still shows `2 produzida(s)` in the main content.

- [ ] **Step 2: Escopar a asserção existente**

In `tests/e2e/producao.spec.ts:216`, preserve the exact text and visibility check, but resolve it through `#astryx-app-shell-main` before calling `toBeVisible()`. Do not change the production flow, test data, or the subsequent stock assertions.

- [ ] **Step 3: Verificar o teste mobile corrigido**

Run:

```bash
pnpm exec playwright test tests/e2e/producao.spec.ts --project=mobile --grep "RF-505/803" --workers=1
```

Expected: 1 passed; no strict-mode violation; the assertions for `Saldo: 2.000 g` and `Produção` also pass.

- [ ] **Step 4: Verificar a regressão desktop**

Run:

```bash
pnpm exec playwright test tests/e2e/producao.spec.ts --project=desktop --grep "RF-505/803" --workers=1
```

Expected: 1 passed with the same business assertions.

- [ ] **Step 5: Rodar a suíte E2E selecionada e revisar o diff**

Run:

```bash
pnpm exec playwright test tests/e2e/equipe.spec.ts tests/e2e/vitrine.spec.ts tests/e2e/estoque.spec.ts tests/e2e/producao.spec.ts
git diff --check
git status --short
```

Expected: no production-file changes; the corrected assertion passes. Any unrelated transient signup failure must be reported and reproduced in isolation, not “fixed” speculatively.

- [ ] **Step 6: Commit the test-only correction**

```bash
git add tests/e2e/producao.spec.ts
git commit -m "test(estoque): RF-505 escopa seletor E2E da produção"
```

