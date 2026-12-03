# Tarefas: Cadastro de fornecedores

- [x] T1 — cobrir no serviço a listagem ordenada e isolada por tenant, observando a falha antes da implementação (`lib/services/fornecedores.ts`, `tests/integracao/fornecedores-e-custos.test.ts`)
- [x] T2 — implementar `listarFornecedores(tenantId)` com `prismaDoTenant` e fazer o teste de integração passar (`lib/services/fornecedores.ts`)
- [x] T3 — adicionar schema de filtros, paginação por cursor e detalhe tenant-aware (`lib/schemas/fornecedor.ts`, `lib/services/fornecedores.ts`, `app/api/v1/fornecedores/route.ts`, `tests/integracao/fornecedores-e-custos.test.ts`)
- [x] T4 — substituir a tela única por lista paginada no padrão de Insumos/Clientes (`components/fornecedores/lista-de-fornecedores.tsx`, `app/(app)/fornecedores/page.tsx`)
- [x] T5 — criar formulário dedicado no padrão de catálogo e rotas de novo/edição (`components/fornecedores/formulario-fornecedor.tsx`, `app/(app)/fornecedores/novo/page.tsx`, `app/(app)/fornecedores/[id]/editar/page.tsx`)
- [x] T6 — manter navegação, rastreabilidade e atualizar testes focados (`components/shell/*`, `docs/rastreabilidade.md`)
- [x] T7 — executar validação final e revisar a tela construída (`pnpm lint`, `pnpm typecheck`, `pnpm test:unit`, `pnpm test:isolamento`, `pnpm build`, `pnpm exec astryx doctor --built .`)

## Validação

- [x] teste de integração relevante e isolamento tenant-aware (`4/4` no arquivo de fornecedores)
- [x] `pnpm lint`
- [x] `pnpm typecheck`
- [x] `pnpm test:unit` (`831/831`)
- [x] `pnpm test:isolamento` (`185/186`; 1 falha preexistente em `recalculo-nutricional.test.ts`)
- [x] `pnpm build`
- [x] `pnpm exec astryx doctor --built .` (`26 pass`, `0 fail`, 1 aviso preexistente)
- [ ] E2E não é obrigatório para esta tela; executar apenas se a validação manual revelar regressão de jornada crítica
