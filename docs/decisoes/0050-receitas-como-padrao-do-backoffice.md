# ADR 0050 — Receitas como módulo de referência do backoffice

- **Status:** aceita
- **Data:** 2026-12-04
- **RFs:** RF-201, RF-203, RF-204 (referência); aplica-se a listas/formulários CRUD do painel
- **Complementa:** [ADR 0038](0038-painel-desktop-formularios.md), [ADR 0040](0040-paginacao-e-formularios-do-backoffice.md)

## Contexto

Listas e formulários do backoffice divergiam em tamanho de página, jornada entre abas, estados vazios e persistência parcial. O módulo de **receitas** concentrou as decisões recentes de UX (paginação visível, abas numeradas, “salvar e continuar”, painel denso). Sem um módulo canônico, cada ajuste reinventava o padrão.

## Decisão

1. **Receitas é a referência.** Novos módulos e refactors de CRUD do painel espelham `components/receitas/` e o guia [`docs/padroes/backoffice-crud.md`](../padroes/backoffice-crud.md). Exceções (Kanban de pedidos, estoque com Typeahead, piloto shadcn) ficam documentadas nas ADRs próprias e não invalidam este padrão para listas/formulários clássicos.
2. **Lista:** SSR da primeira página + `useFiltrosDaUrl` + `usePaginacaoPorCursor` + `PaginacaoDeLista`; filtros na URL; `Table` no desktop e `CartaoDeLista` no mobile; `EmptyState` distinto para “sem cadastro” vs “filtro sem resultado”; `Banner` de erro com retry. Limite padrão: `LIMITE_PADRAO_LISTA` (15) em `lib/ui/limites-de-lista.ts`.
3. **Formulário longo:** `PainelDeFormulario` com `usarAbas`, abas numeradas na ordem da tarefa, botões “Continuar para…”, persistência por etapa quando o domínio exigir (ex.: itens antes da nutrição) e `?etapa=` na URL após criar/avançar — nunca remountar na primeira aba após “continuar”.
4. **Ação principal de sair** permanece no resumo/custo (“Salvar e sair”); ações de etapa são secundárias e explícitas sobre o destino.
5. **Remoção na edição:** botão destrutivo “Excluir …” com `ConfirmacaoDestrutiva` (`AlertDialog`), chamando o `DELETE` do recurso (soft delete quando for a regra do domínio, ex. receita). Sucesso volta à lista; conflito de uso (`EM_USO`) vira mensagem visível. A ação também deve estar na listagem inicial, conforme [ADR 0053](0053-exclusao-na-listagem.md).
6. **Migração:** outros módulos alinham-se sob demanda (issue/PR), priorizando o mesmo limite de página, a jornada de abas e a ação de exclusão quando o formulário for de cadastro. Não é obrigatório reescrever tudo de uma vez.

## Consequências

- Agentes e PRs usam o guia e o código de receitas como checklist antes de inventar layout ou paginação.
- Insumos já usa limite 15; receitas passa a usar o mesmo. Listas ainda em 50 migram quando tocadas.
- ADR 0038/0040 continuam válidas; esta ADR escolhe o **exemplo concreto** e fecha o tamanho de página padrão.

## Código de referência

| Peça | Arquivo |
| --- | --- |
| Lista | `components/receitas/lista-de-receitas.tsx` |
| Formulário + jornada | `components/receitas/formulario-receita.tsx` |
| Etapas | `components/receitas/etapas-da-receita.ts` |
| Persistência de etapa | `components/receitas/use-persistencia-da-receita.ts` |
| Excluir com confirmação | `components/comuns/confirmacao-destrutiva.tsx` |
| Painel | `components/comuns/painel-de-formulario.tsx` |
| Paginação | `components/comuns/use-paginacao-por-cursor.ts`, `paginacao-de-lista.tsx` |
| Limite | `lib/ui/limites-de-lista.ts` |
