# Tarefas: Estoque no padrão de formulário, com autocomplete e abas

- [x] T1 — adicionar `rotuloDaIdentidade` ao `PainelDeFormulario`, mantendo "Identificação" como padrão (`components/comuns/painel-de-formulario.tsx`)
- [x] T2 — criar o seletor de item com `Typeahead` e busca no servidor (`components/estoque/seletor-de-item-de-estoque.tsx`)
- [x] T3 — reorganizar `/estoque` em abas Item, Movimentação, Histórico e Compras (`components/estoque/estoque-de-insumos.tsx`)
- [x] T4 — ajustar a aba de compras e a busca de insumo (`components/estoque/compras-registradas.tsx`)
- [x] T5 — simplificar os dados carregados pela página (`app/(app)/estoque/page.tsx`)
- [x] T6 — cobrir a busca por nome e o isolamento nos testes de integração (`tests/integracao/estoque-insumos.test.ts`, `tests/integracao/estoque-produtos.test.ts`)
- [x] T7 — atualizar o cenário E2E existente para o novo fluxo (`tests/e2e/estoque.spec.ts`)
- [x] T8 — validar e documentar (`docs/rastreabilidade.md`, ADR 0041 e seção 19)

## Validação

- [x] `pnpm lint`
- [x] `pnpm typecheck`
- [x] testes unitários relevantes (`pnpm test:unit`: 818 passaram)
- [x] `pnpm test:isolamento` (180/181; falha preexistente e não relacionada em `tests/integracao/recalculo-nutricional.test.ts`)
- [x] `pnpm build`
- [ ] E2E não executado por padrão; cenário `tests/e2e/estoque.spec.ts` foi atualizado para abas e autocomplete

