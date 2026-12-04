# ADR 0054 — Lista de saldos do estoque

- Status: aceita
- Data: 2026-12-04

## Contexto

O ADR 0041 tirou a tabela de visão geral de `/estoque` e fez do `Typeahead` a porta de entrada. Na operação, o produtor precisa pesquisar itens, ver saldos e a situação em relação ao mínimo sem escolher um item antes.

## Decisão

`/estoque` abre numa lista alinhada ao padrão de receitas (ADR 0050): busca e filtro de situação na URL, cursor com `LIMITE_PADRAO_LISTA` (15), `Table` no desktop e `CartaoDeLista` no mobile, para insumos e produtos prontos. A ação **Gerenciar** abre o formulário de mínimo, movimentação e histórico do item, preservando os filtros da lista ao voltar. Compras e importação da nota ficam no cabeçalho para Dono e Gerente.

## Consequências

A entrada deixa de depender do autocomplete. O ADR 0041 permanece válido para a jornada do item e para a paginação do histórico e das compras. Reverter exige restaurar o Typeahead como única entrada.

## Rastreabilidade

RF-801, RF-802, RF-804, RF-805. Código em `components/estoque/{painel-de-estoque,lista-de-saldos,gerenciar-item-de-estoque}.*` e serviços de listagem com `limite` e `situacao`.
