# Nutritional Priority Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o núcleo nutricional do Pratio na ordem #67 → #68 → #72 → #69 → #70, com dados rastreáveis, valores ausentes mantidos como desconhecidos, cálculos determinísticos e etiqueta bloqueada até que os dados e requisitos regulatórios estejam completos.

**Architecture:** Criar uma base nutricional normalizada, com catálogo de nutrientes e fontes versionadas, composição por insumo, cálculo puro em `lib/domain/`, persistência de resultados derivados por tenant e uma camada de prontidão regulatória para ficha, etiqueta e vitrine. O catálogo de referência continua global e somente leitura; vínculo, sobrescritas, cálculos, alergênicos e publicações pertencem ao tenant da sessão.

**Tech Stack:** Next.js 16, TypeScript, Prisma 7, PostgreSQL 16, Decimal.js, Zod, Vitest, React/Astryx v0.7.17, jsPDF + jsPDF-AutoTable.

**Spec:** [`docs/superpowers/specs/2026-12-02-nutricao-prioritaria-design.md`](/Users/alorencatto/Developer/pratio/docs/superpowers/specs/2026-12-02-nutricao-prioritaria-design.md)

## Global Constraints

- Implementar somente o escopo F2 e os RFs desta sequência: RF-105, RF-209, RF-1001, RF-1005, RF-212, RF-210, RF-211 e RF-1002.
- Cada PR deve citar seus RFs no código de domínio relevante, nos testes, no corpo da PR e em `docs/rastreabilidade.md`.
- Nenhuma query de negócio pode receber `tenantId` do payload, query string ou rota; usar somente o tenant da sessão e `prismaDoTenant(tenantId)`.
- Catálogo de referência é global, somente leitura para tenants. Toda escrita de vínculo, sobrescrita, cálculo, ingrediente ou alergênico é tenant-scoped.
- `0` significa valor conhecido igual a zero. `null`/ausente, junto de um estado explícito, significa desconhecido, ausente ou traço. Nunca converter desconhecido para zero.
- Cálculos ficam em funções puras de `lib/domain/`, sem Prisma, cookies, headers ou efeitos colaterais.
- Valores devem conservar unidade e precisão internamente com Decimal.js; arredondamento é aplicado somente na projeção de apresentação/rotulagem.
- A composição deve preservar origem, versão, estado, marcadores de fonte e lista de nutrientes faltantes.
- Recálculo de custo não pode alterar nutrição, e alteração de preço não pode invalidar cálculo nutricional.
- Mudança em insumo, referência, composição, fator, rendimento, peso final ou configuração de porção deve recalcular o resultado nutricional e marcar publicações derivadas como desatualizadas.
- A etiqueta somente é “pronta” quando o checklist regulatório completo retornar sem bloqueadores. Ficha técnica, preview e vitrine parcial não podem ser apresentados como etiqueta pronta.
- UI existente deve usar Astryx; não introduzir `div`, `span`, `button`, CSS importado, cor fixa ou componente de outra biblioteca.
- Datas de calendário usam `@db.Date`/`ISODateString`; instantes usam UTC. Nenhuma credencial ou licença fica no código.
- Não adicionar OCR, recomendação nutricional, alegações automáticas, RF-705, ZPL/ESC-POS ou promessas de conformidade jurídica automática.

## Review Focus

1. A semântica de desconhecido está preservada em todos os caminhos: importação, vínculo, cálculo, recálculo, API, UI, PDF e vitrine.
2. Cada endpoint novo prova autorização de módulo/papel e isolamento entre dois tenants.
3. O cálculo não aplica fator de cocção duas vezes, não mistura massa/volume/unidade sem conversão explícita e não produz resultado completo com entrada incompleta.
4. A licença/termos da TACO são verificados por escrito antes da importação real; o repositório não recebe uma cópia da base sem autorização documentada.
5. A etiqueta distingue “preview/ficha gerada” de “etiqueta pronta” e explica todos os bloqueadores.
6. Os cinco PRs são compiláveis isoladamente na ordem proposta, sem depender de uma alteração futura já aplicada.

## Evidence and Decisions Already Accepted

- A fonte oficial da TACO publicada pelo NEPA/UNICAMP permite reprodução total ou parcial com citação da fonte, mas isso não é tratado como autorização suficiente para redistribuição comercial em um SaaS. Antes de importar, obter confirmação escrita específica para incorporação e redistribuição comercial, guardar contato, URL, versão, data, termos e evidência em `docs/decisoes/0036-taco-licenca-e-redistribuicao.md`.
- Registrar o checklist de rotulagem adotado e seu escopo em `docs/decisoes/0037-rotulagem-nutricional-mvp.md`, referenciando RDC 429/2020, IN 75/2020, RDC 727/2022 e orientações vigentes da Anvisa.
- Escopo inicial de etiqueta pronta: produto sólido ou semissólido, uma unidade de venda/embalagem, com dados suficientes para uma única tabela. Bebidas e kits podem ter ficha técnica e preview quando suportados, mas permanecem bloqueados para estado “etiqueta pronta” até regra própria.
- Porção é explícita no produto: quantidade, unidade, medida caseira opcional e porções por embalagem. A unidade vendida só é usada como padrão inicial quando configurada de forma explícita.
- Não haverá conversão automática massa↔volume↔unidade. A conversão exigirá densidade ou peso por unidade informado e rastreável; sem isso, o componente fica incompleto.
- Recálculo ocorrerá de forma síncrona ao salvar mudanças de composição, referência, sobrescrita, rendimento ou fator. Publicações derivadas ficam desatualizadas e a etiqueta pronta é bloqueada até o próximo cálculo completo.
- Valores legados não nulos serão migrados como sobrescrita manual com origem `LEGADO`; campos legados nulos continuarão desconhecidos.
- Alergênicos usam vocabulário controlado e os estados `CONTEM`, `PODE_CONTER` e `DESCONHECIDO`; ausência de registro nunca é exibida como “não contém”.
- A primeira saída térmica será PDF em formato de rolo de 80 mm; não haverá protocolo de impressora nesta entrega.

## Current Code Map

Use this map before editing. Re-read each target file immediately before its task and inspect the relevant Next.js guide when changing a page or route.

- Schema/tenant: `prisma/schema.prisma`, `lib/tenant/regras-de-tenant.ts`, `lib/tenant/prisma-do-tenant.ts`, `lib/tenant/contexto-do-tenant.ts`.
- Domain primitives: `lib/domain/decimal.ts`, `lib/domain/conversao-unidades.ts`, `lib/domain/explosao-insumos.ts`, `lib/domain/permissoes.ts`.
- Existing services: `lib/services/insumos.ts`, `lib/services/receitas.ts`, `lib/services/produtos.ts`, `lib/services/cascata.ts`.
- Existing routes: `app/api/v1/insumos/`, `app/api/v1/receitas/`, `app/api/v1/produtos/`.
- Existing UI: `components/insumos/formulario-insumo.tsx`, `components/receitas/formulario-receita.tsx`, `components/produtos/formulario-produto.tsx`, `app/(app)/insumos/`, `app/(app)/receitas/`, `app/(app)/produtos/`, `components/cardapios/vitrine-cardapio.tsx`.
- Existing PDF patterns: `lib/services/recibo-de-pedido.ts`, `lib/services/lista-compras-exportacao.ts`.
- Existing tests: `tests/integracao/receitas-produtos.test.ts`, `tests/integracao/isolamento-de-tenant.test.ts`, `lib/domain/*.test.ts`.

## Dependency Graph and PR Boundaries

```text
#67 RF-105: source/catalog/link/override
              │
              ▼
#68 RF-209/RF-1001: macros, portions, recipe/product calculation
              │
              ├──────────────► #72 RF-1005: vitamins/minerals and coverage
              │
              └──────────────► #69 RF-212: ingredients/allergens and review
                                      │
                                      ▼
                         #70 RF-210/211/1002: ficha, etiqueta, vitrine
```

Each issue is one PR, in this order:

| PR | Issue/RF | Deliverable | Required gate before merge |
|---|---|---|---|
| 1 | #67 / RF-105 | TACO license gate, normalized source/reference data, lookup, tenant link and manual override | Source terms documented; no unauthorized TACO import; import/link/permission/isolation tests pass |
| 2 | #68 / RF-209, RF-1001 | Pure macro calculation, portion/100 g or ml projections, persisted result, recalc and product/recipe API/UI | Complete vs incomplete states and recalc tests pass; no null→zero path |
| 3 | #72 / RF-1005 | Vitamins/minerals in the same nutrient model, conversions, coverage and UI | Micronutrient conversion, missingness, permissions and isolation pass |
| 4 | #69 / RF-212 | Ordered ingredients, derived allergen union, manual review and audit | `CONTEM`/`PODE_CONTER`/`DESCONHECIDO` propagation and review invalidation pass |
| 5 | #70 / RF-210, RF-211, RF-1002 | Ficha PDF A4, 80 mm label PDF, readiness checklist, public nutrition gating | Required data/regulatory checklist, stale-result blocking, PDF and vitrine tests pass |

No PR may merge if it changes another issue's behavior without adding the corresponding RF to traceability and acceptance tests. A dependency-only migration may be included in the earlier PR, but later behavior must remain disabled until its own PR.

## Shared Data Model Contract

Implement this contract incrementally in the issue PRs, not as one speculative migration.

### Reference and nutrient catalog

- Add `FonteNutricional` with stable code, name, version, source URL, checksum, license/terms verification status, verification timestamp and import timestamp.
- Add `Nutriente` with stable key, Portuguese name, unit (`KCAL`, `G`, `MG`, `UG`), display order, group and `obrigatorioRotulo`.
- Replace the six fixed nutrient columns as the source of truth with `AlimentoReferenciaNutriente`: reference, nutrient, nullable Decimal value, explicit state (`CONHECIDO`, `TRACO`, `AUSENTE`), unit and source marker. Keep compatibility projections only while existing callers are migrated.
- Keep `AlimentoReferencia` global and read-only; uniqueness is source + source code. The importer must be versioned, checksum-checked and idempotent.

### Tenant composition and calculated result

- Add tenant-scoped nutrient values for `Insumo`, including origin (`REFERENCIA`, `OVERRIDE`, `LEGADO`), state, unit and optional note/source marker.
- Add a persisted `CalculoNutricional` per recipe/product and child nutrient rows with nullable value, explicit state, unit, missing nutrient keys, input hash, calculated-at and freshness state (`COMPLETO`, `INCOMPLETO`, `DESATUALIZADO`). Every row carries `tenantId` and has tenant-safe composite relations.
- Add explicit product portion fields: quantity, unit, optional home measure, portions per package, and the label-scope classification used by the readiness checker.
- Do not use the existing cost helper that maps `null` to zero for nutrition.

### Allergens and ingredients

- Add controlled allergen records for insumo/product with tenant, key, state, origin, review timestamp and audit metadata.
- Preserve product ingredient text/order and a derivation hash/timestamp. A manual edit must not be silently overwritten by a later derivation; it creates a pending review state.

### Regulatory projection

- Keep `lib/domain/rotulagem.ts` pure. It receives a complete projection, not Prisma models, and returns `pronta: boolean` plus stable blockers/codes.
- Version the checklist as a constant and persist the checklist version used by a publication so a future regulatory change can invalidate stale labels.

## Implementation Tasks

### PR 1 — #67 / RF-105 — TACO, referência e vínculo

#### Task 1: License gate and import contract

- [x] Re-read the RF-105, TACO-related sections in `docs/produto-saas.md`, the official NEPA/UNICAMP TACO publication, and the current `AlimentoReferencia` schema.
- [x] Create `docs/decisoes/0036-taco-licenca-e-redistribuicao.md` with the source URL, edition/version, access date, contact, exact written permission or the blocking reason, allowed use, attribution text, redistribution restriction and checksum policy.
- [x] Add a test fixture containing synthetic reference rows only; never commit a TACO dump before the written commercial-SaaS permission is recorded.
- [x] Define the importer input contract (source version, source code, name, base, nutrient values, units, missingness and trace markers) in a Zod schema and make an unauthorized/unverified source fail before any database write.
- [x] Run the fixture validation and a dry-run import test; expected result is deterministic validation with no production write.
- Commit: `docs(nutricao): RF-105 documenta gate de licenca da TACO`.

#### Task 2: Reference schema and migration

- [x] Write a failing integration test that asserts new source/nutrient/reference records are global read-only and that tenant business queries cannot address another tenant.
- [x] Add the normalized `FonteNutricional`, `Nutriente` and `AlimentoReferenciaNutriente` models/enums, migrate the current fixed fields as compatibility projections, and add the tenant nutrient override model with composite tenant keys.
- [x] Update `MODELOS_COM_TENANT`, global-read-only declarations, seed metadata and test factories; verify generated Prisma types and migration SQL.
- [x] Make the migration preserve legacy nulls as unknown and non-null legacy nutrient values as origin `LEGADO`, without inventing values for missing nutrients.
- [x] Run the migration against a clean database and a database containing a legacy row; expected result is one idempotent reference and no cross-tenant row visibility.
- Commit: `feat(nutricao): RF-105 adiciona catalogo nutricional versionado`.

#### Task 3: Importer and lookup service

- [x] Write failing tests for checksum mismatch, duplicate source code, idempotent re-import, explicit zero, unknown value, trace marker and source/version provenance.
- [x] Implement the pure parsing/normalization layer and a transaction-scoped importer; the second import of the same source/checksum must create no duplicate references or nutrient rows.
- [x] Implement tenant-safe lookup by name/source code and link an `Insumo` to a global `AlimentoReferencia` only through a session-resolved tenant.
- [x] Expose source version, base, supported units and missing nutrients in the service result; never collapse absent values into zero.
- [x] Run unit tests for parsing and integration tests for idempotence/provenance.
- Commit: `feat(nutricao): RF-105 implementa importacao e busca de referencias`.

#### Task 4: Link, override, permissions and API

- [x] Write failing API tests for `NUTRICAO` module access, `DONO`/`GERENTE` mutation, forbidden catalog edits, tenant A/B isolation and rejection of a client-supplied tenant ID.
- [x] Add `lib/tenant/guard-nutricao.ts` and Zod schemas for link/override payloads; preserve existing catalog read behavior only where the session has the nutrition module.
- [x] Implement link/reference and manual override services with audit metadata. A manual override must retain the reference value and state so a later recalculation remains explainable.
- [x] Add or extend v1 routes under `app/api/v1/insumos/` for reference search, link and nutrient override; use the repository error format and no-store responses for sensitive tenant data.
- [x] Run route integration tests with two tenants and all relevant roles; expected result is no unauthorized read/write or cross-tenant response.
- Commit: `feat(insumos): RF-105 permite vinculo e sobrescrita nutricional`.

#### Task 5: Insumo UI and PR gate

- [x] Update the existing insumo form/detail to show reference, source/version, nutrient states and override controls in Brazilian Portuguese; unknown must be visible as “desconhecido”, not `0`.
- [x] Read Astryx props for every new component and run the existing-page workflow; do not scaffold a new page unnecessarily.
- [x] Add component/API coverage for disabled module, forbidden role, empty reference result and explicit unknown/trace presentation.
- [x] Run `pnpm exec astryx doctor --built app`, `pnpm lint`, `pnpm typecheck`, targeted unit/integration tests and `pnpm test:isolamento`.
- [x] Update `docs/rastreabilidade.md` with `RF-105 → arquivos → testes`; review that this PR contains no real TACO data unless the license ADR has positive evidence.
- Commit: `test(nutricao): RF-105 cobre permissoes e isolamento do vinculo`.
- PR title: `feat(nutricao): #67 RF-105 TACO e vínculo de insumos`.

### PR 2 — #68 / RF-209 and RF-1001 — calorias e macros

#### Task 6: Pure macro calculation contract

- [x] Write failing unit tests in `lib/domain/nutricao.test.ts` for one ingredient, multiple ingredients, subrecipe, correction factor, cooking factor, final yield, per portion, per 100 g/ml, zero-known value, unknown value, trace value, unit incompatibility and repeated recalculation.
- [x] Define `EntradaNutriente`, `ComponenteNutricional`, `ResultadoNutricao` and the explicit coverage/missingness types in `lib/domain/nutricao.ts`.
- [x] Implement the pure calculator using Decimal.js: convert only compatible units, apply correction/cooking exactly once according to `BaseNutricional`, sum known values, retain unknowns, calculate final weight only when sufficient, and return `INCOMPLETO` with stable missing keys when not sufficient.
- [x] Assert that a missing nutrient in one component cannot become zero in the aggregate and that `0` remains zero.
- [x] Run the domain test file before touching Prisma; expected initial RED tests become GREEN without database access.
- Commit: `feat(nutricao): RF-209 implementa calculo puro de macros`.

#### Task 7: Persisted calculation and product portion configuration

- [x] Write failing integration tests for persisted calculation state, input hash, freshness, product portion fields and migration of existing nullable macros.
- [x] Add `CalculoNutricional`/nutrient result models and explicit product portion fields; keep legacy product columns as projections during the migration window.
- [x] Add the nutrition result serializer that includes per portion, per 100 g/ml, state, missing list, source summary and calculated timestamp.
- [x] Ensure the Prisma transaction stores a complete result only when the pure calculator says complete; otherwise persist incomplete state and nullable affected values.
- [x] Run migration tests with a product whose legacy macros are partially null; expected result is partial/unknown, never zero-filled.
- Commit: `feat(produtos): RF-209 persiste resultado nutricional e porcao`.

#### Task 8: Recalculation service and cascade

- [x] Write failing integration tests that change an ingredient quantity, reference value, override, correction/cooking factor, yield and final weight; each must update the calculation hash/result synchronously.
- [x] Implement `lib/services/nutricao.ts` to resolve tenant data, expand recipe/subrecipe composition through existing domain expansion, call the pure calculator and persist the result in one transaction.
- [x] Add a nutrition-specific cascade path rather than mixing nutrition assumptions into cost-only `recalcularCascata`; price-only changes must leave nutrition hash/result unchanged.
- [x] Mark product/vitrine/label projections stale after a source change; stale data cannot be reported as current or label-ready.
- [x] Run recalc tests for recipe and product, including a second identical recalculation that is deterministic and does not duplicate rows.
- Commit: `feat(nutricao): RF-209 adiciona recalc e cascata nutricional`.

#### Task 9: API, permissions and product/recipe UI

- [x] Write failing route tests for calculation read, manual recalculation, module guard, `DONO`/`GERENTE` mutation, read-only role, tenant A/B and forbidden cost leakage.
- [x] Implement v1 endpoints for nutritional calculation/result and recalculation, preserving the existing cost permission boundary and adding `NUTRICAO` authorization.
- [x] Update product and recipe forms/details to configure portion and show macros with state, unit and missing nutrients; do not allow editing derived values as if they were source values.
- [x] Update public serialization only to expose nutritional data when `exibirNutricional` is true, result is complete and not stale; incomplete results remain hidden or explicitly marked incomplete according to the existing public contract.
- [x] Run `pnpm test:unit`, targeted integration tests, `pnpm test:isolamento`, `pnpm lint` and `pnpm typecheck`.
- Commit: `feat(nutricao): RF-1001 exibe macros por porcao e por cem`.

#### Task 10: PR gate

- [x] Update `docs/rastreabilidade.md` for RF-209/RF-1001 with calculation, recalc, permission and isolation tests.
- [x] Verify the PR does not claim vitamin/mineral, allergen or label readiness, which remain in later PRs.
- PR title: `feat(nutricao): #68 RF-209 e RF-1001 calorias e macros`.

### PR 3 — #72 / RF-1005 — vitaminas e minerais

#### Task 11: Extend the nutrient model without changing macro semantics

- [x] Write failing tests for at least one vitamin in `MG`/`UG`, one mineral, explicit unit conversion, trace, zero-known and missing values; include per portion and per 100 g/ml projections.
- [x] Extend nutrient seed/catalog metadata for vitamins and minerals with Portuguese labels, unit, group, order and regulatory relevance; use the already-approved source/version from #67 or stop at the same license gate.
- [x] Implement `lib/domain/conversoes-nutricionais.ts` with explicit supported conversions and rejection of incompatible conversions; no implicit density or mass/volume conversion.
- [x] Extend the pure calculator/result serializer to handle micronutrients without changing existing macro results or null semantics.
- [x] Run unit tests against the same calculation input and assert macros are byte-for-byte/Decimal-equivalent before and after micronutrient support.
- Commit: `feat(nutricao): RF-1005 adiciona vitaminas e minerais ao catalogo`.

#### Task 12: Coverage, API and UI

- [x] Write failing tests for per-nutrient coverage, missing list, source/version display, recalculation after micronutrient override, permission and tenant isolation.
- [x] Implement the coverage service/API and update the nutrition projection so consumers can distinguish complete macros from incomplete micronutrients.
- [x] Update insumo, recipe and product views with a grouped vitamins/minerals section and explicit coverage status; do not generate health claims or recommendations.
- [x] Run unit/integration/isolamento tests, `pnpm lint`, `pnpm typecheck`, and Astryx doctor for the changed app build.
- [x] Update `docs/rastreabilidade.md`; confirm that label readiness still blocks on required nutrients and that unknown micronutrients are not zero.
- Commit: `feat(nutricao): RF-1005 exibe cobertura de micronutrientes`.
- PR title: `feat(nutricao): #72 RF-1005 vitaminas e minerais`.

### PR 4 — #69 / RF-212 — ingredientes e alergênicos

#### Task 13: Allergen vocabulary and pure derivation

- [x] Write failing unit tests for ordered ingredients, nested recipe expansion, allergen union, `CONTEM`, `PODE_CONTER`, `DESCONHECIDO`, duplicate collapse, empty input and manual override precedence.
- [x] Define controlled allergen keys and `EstadoAlergenico`/origin types in `lib/domain/alergenicos.ts`; unknown and no-record are distinct from “does not contain”.
- [x] Implement pure derivation over the ordered ingredient tree, retaining the strongest relevant state and a source trace for each allergen.
- [x] Add tests proving a missing child review propagates `DESCONHECIDO` and that a manual product review is not silently replaced by later ingredient derivation.
- [x] Run the domain tests before service integration.
- Commit: `feat(alergenicos): RF-212 deriva ingredientes e alergênicos`.

#### Task 14: Schema, review state, API and audit

- [x] Write failing integration tests for ingredient/product allergen records, manual review, pending review after composition change, audit metadata, permission and tenant isolation.
- [x] Add tenant-scoped allergen records, ingredient derivation hash/timestamp and product review state; retain existing text only as a compatibility projection until the new source is populated.
- [x] Implement service methods to derive, review, revise and invalidate allergen data in the same transaction as composition changes.
- [x] Add Zod schemas and v1 routes for allergen review; enforce `NUTRICAO` and `DONO`/`GERENTE` for mutations and never accept tenant identity from input.
- [x] Run integration tests with two tenants and a role without catalog edit permission.
- Commit: `feat(alergenicos): RF-212 adiciona revisao auditavel por tenant`.

#### Task 15: UI and PR gate

- [x] Update insumo and product screens to show ordered ingredients, source trace, allergen state and “revisão pendente” in pt-BR.
- [x] Add UI/API tests for explicit unknown, manual review, stale derivation, disabled module and forbidden role.
- [x] Run Astryx doctor, lint, typecheck, unit tests and `pnpm test:isolamento`.
- [x] Update `docs/rastreabilidade.md`; do not expose “não contém” for an empty or unreviewed allergen set.
- Commit: `test(alergenicos): RF-212 cobre propagacao e isolamento`.
- PR title: `feat(alergenicos): #69 RF-212 ingredientes e alergênicos`.

### PR 5 — #70 / RF-210, RF-211 and RF-1002 — ficha, etiqueta e vitrine

#### Task 16: Regulatory checklist and readiness domain

- [ ] Re-read the current ANVISA material and create `docs/decisoes/0037-rotulagem-nutricional-mvp.md` with source versions, adopted scope, required fields, rounding/format rules, allergen wording, responsibility and explicit out-of-scope cases.
- [ ] Write failing unit tests for `lib/domain/rotulagem.test.ts`: complete solid/semisolid product, missing macro, missing mandatory micronutrient, unknown portion, missing ingredient order, allergen review pending, stale calculation, missing validity/producer data, drinks/kits and explicit trace values.
- [ ] Implement `validarProntidaParaEtiqueta()` as a pure function returning stable blocker codes, human-readable pt-BR messages and checklist version. It must reject incomplete or stale nutrition and unresolved ingredients/allergens.
- [ ] Add tests proving ficha/preview can be generated from partial data while readiness remains false, and proving a complete zero value is accepted as known.
- [ ] Run domain tests and review every blocker against `docs/produto-saas.md` sections 10, 16, 21 and 22.
- Commit: `feat(rotulagem): RF-211 cria checklist de prontidao regulatoria`.

#### Task 17: Ficha técnica PDF A4

- [ ] Write failing service/route tests for tenant access, cost-sensitive fields, nutrition projection, ingredient order, allergen status, source/freshness metadata, PDF content type, inline disposition and `Cache-Control: private, no-store`.
- [ ] Implement `lib/services/fichas-tecnicas.ts` as a tenant-scoped projection service using the existing jsPDF patterns; include ingredients, preparation, cost only when authorized, macros/micronutrients with units/state and a visible incomplete notice when applicable.
- [ ] Add `app/api/v1/produtos/[id]/ficha/route.ts` with session, tenant and role guards; never use raw Prisma from the route.
- [ ] Verify PDF generation on a product with unknown nutrition: the PDF is allowed as a ficha/preview but cannot contain wording that implies regulatory label readiness.
- [ ] Run PDF byte/content tests and integration tests with tenants A/B and cost-visible/cost-hidden roles.
- Commit: `feat(rotulagem): RF-210 gera ficha tecnica em PDF`.

#### Task 18: Label PDF 80 mm and readiness blocking

- [ ] Write failing tests that a complete current product generates an A4/80 mm-compatible label PDF, while each missing checklist item returns a deterministic 4xx/domain error with blocker codes and does not generate a “pronta” label.
- [ ] Implement `lib/services/etiquetas.ts` and `app/api/v1/produtos/[id]/etiqueta/route.ts`; use the saved checklist version, current calculation hash, ingredients/allergen review and explicit product portion.
- [ ] Generate the first thermal output as an 80 mm PDF only; do not add ZPL/ESC-POS or claim printer certification.
- [ ] Add tests for rounding/display projection versus internal precision, explicit trace rendering, no-store headers, authorization and tenant isolation.
- [ ] Ensure a label cannot be generated as ready after a source change until synchronous recalc has produced a current complete result.
- Commit: `feat(rotulagem): RF-211 bloqueia etiqueta incompleta e gera PDF`.

#### Task 19: Vitrine/publication gate

- [ ] Write failing tests for `exibirNutricional=false`, incomplete result, stale result, unreviewed allergen, tenant isolation and complete current product.
- [ ] Update `components/cardapios/vitrine-cardapio.tsx` and its server serializer to expose only the approved public nutrition projection when enabled and complete; never expose costs, margins, internal source notes or incomplete values as complete.
- [ ] Add an explicit stale/publication state so changing a product after publication makes the public nutrition block unavailable until recalculation and revalidation.
- [ ] Run UI/API tests on mobile and desktop layouts using Astryx components; run `pnpm exec astryx doctor --built app`.
- Commit: `feat(vitrine): RF-1002 publica nutricao somente quando pronta`.

#### Task 20: Final PR gate

- [ ] Update `docs/rastreabilidade.md` for RF-210/RF-211/RF-1002 with checklist, PDF, permission, stale-state and isolation tests.
- [ ] Run `pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:isolamento`, `pnpm test`, `pnpm build` and the relevant E2E suite.
- [ ] Inspect generated A4 and 80 mm PDFs visually at desktop/mobile-equivalent widths; confirm no clipping, missing unit, false zero or false readiness wording.
- [ ] Confirm each PR has its own migration, tests, documentation and reviewable scope; no later issue is silently included in #70.
- Commit: `test(rotulagem): RF-210 RF-211 RF-1002 valida pdf e vitrine`.
- PR title: `feat(rotulagem): #70 RF-210 RF-211 RF-1002 ficha e etiqueta`.

## Cross-Cutting Test Matrix

Every PR must add or preserve these scenarios at the layer where the behavior is introduced:

| Concern | Required evidence |
|---|---|
| Calculation | Pure Decimal tests for known zero, trace, unknown, incompatible unit, correction/cooking factor, yield, portion and 100 g/ml |
| Recalculation | Source/composition/factor/yield/portion changes update result and hash; identical input is deterministic; stale publication is blocked |
| Missing data | Null/absent stays unknown through DB, service, API, UI, PDF and public projection; incomplete result lists missing keys |
| Permissions | Session/module required; `DONO`/`GERENTE` for mutations; cost data follows existing cost rules; unauthorized calls return standard errors |
| Tenant isolation | Tenant A cannot read, mutate or infer Tenant B's references, overrides, calculations, allergens, PDFs or public state; tenant input is ignored/rejected |
| Provenance | Source/version/checksum/origin/override/audit timestamps survive import, link, calculation and projection |
| UI | Astryx-only, pt-BR, explicit unknown/trace/partial states, mobile and desktop checks, `astryx doctor` passing |
| PDF | Correct content type, inline disposition, private no-store, stable projection, no cost leak, no false label-ready claim |

## Final Verification and Handoff

Before claiming the epic is implemented, run from a clean database and a database seeded with representative tenants:

```bash
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:isolamento
pnpm test
pnpm build
```

Also verify:

- TACO license evidence is positive and complete, or the import remains explicitly blocked and the product does not claim TACO support.
- All five PRs are merged in order with their own traceability entries and no unreviewed schema compatibility code.
- No nutrient value became zero because it was missing.
- A change in an ingredient invalidates the current calculation/publication and cannot leave a stale label marked ready.
- Label readiness is denied for every missing data/regulatory case in the checklist and accepted for complete known-zero values.
- The generated A4 ficha and 80 mm PDF were visually inspected and the current ANVISA checklist/version is recorded.
