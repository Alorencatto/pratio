# Plano: Estoque no padrão de formulário, com autocomplete e abas

**Spec:** `docs/sdd/2026-12-03-estoque-formulario-abas/spec.md`

## Abordagem

Transformar `EstoqueDeInsumos` em um formulário com `PainelDeFormulario` (`usarAbas`) e `SegmentedControl` para alternar o tipo de estoque. A escolha do item passa a usar `Typeahead` com `searchSource` que consulta as rotas GET existentes; o item selecionado alimenta as abas de mínimo, movimentação e histórico. Compras permanece restrita a Dono/Gerente e ocupa a última aba.

Nenhum contrato de API ou regra de domínio muda. A tela deixa de exibir a tabela paginada de itens; o autocomplete é a entrada para qualquer item ativo. O histórico continua paginado por cursor.

## Arquivos e contratos

| Área | Arquivos prováveis | Mudança |
| --- | --- | --- |
| Domínio | — | Nenhuma regra nova. |
| API/dados | `app/api/v1/estoque/**` | Reutiliza GET/PATCH/POST existentes; sem contrato novo. |
| UI | `components/comuns/painel-de-formulario.tsx` | Novo rótulo opcional `rotuloDaIdentidade`, com padrão atual. |
| UI | `components/estoque/seletor-de-item-de-estoque.tsx` | Novo `Typeahead` com busca no servidor e resumo do item. |
| UI | `components/estoque/estoque-de-insumos.tsx` | Painel com abas, `SegmentedControl` e estado compartilhado. |
| UI | `components/estoque/compras-registradas.tsx` | Encaixe na aba e busca no seletor de insumo. |
| UI | `app/(app)/estoque/page.tsx` | Passa apenas os dados necessários para a tela. |
| Testes | `tests/integracao/estoque-insumos.test.ts`, `tests/integracao/estoque-produtos.test.ts` | Busca por nome e isolamento entre tenants. |
| Testes | `tests/e2e/estoque.spec.ts` | Atualizar seletores para abas e autocomplete. |

## Ordem e riscos

1. Adicionar `rotuloDaIdentidade` ao painel de formulário, sem mudar o padrão.
2. Criar o seletor com `Typeahead` e a fonte de busca.
3. Reorganizar a tela em abas e preservar as ações existentes.
4. Ajustar os dados da página e a aba de compras.
5. Atualizar testes, rastreabilidade e validação.

Riscos: comportamento do `Typeahead` (busca assíncrona, foco e acessibilidade); perda da visão geral em tabela, registrada como decisão de escopo; E2E desatualizado até o ajuste do cenário existente.
