# ADR 0041 — Estoque com autocomplete e abas

- Status: aceita
- Data: 2026-12-03

## Contexto

A tela de estoque (RF-801, RF-802, RF-804 e RF-805) usava uma tabela paginada com busca e um painel de gerenciamento solto abaixo dela. As telas de receitas e produtos já seguem o padrão de formulário com abas do ADR 0038/0040, e a escolha de um item de estoque dependia de localizar a linha na página atual.

## Decisão

- `/estoque` passa a ser um `PainelDeFormulario` com abas: Item, Movimentação, Histórico e Compras registradas.
- A escolha do item usa `Typeahead` com busca no servidor nas rotas existentes (`GET /api/v1/estoque/insumos?busca=` e `GET /api/v1/estoque/produtos?busca=`), sem endpoint novo.
- A alternância Insumos/Produtos prontos usa `SegmentedControl`; trocar o tipo reinicia seleção, histórico e mensagens.
- A tabela de visão geral sai da tela. O autocomplete é a entrada para qualquer item ativo; a paginação por cursor continua apenas no histórico de movimentações e nas compras registradas.
- Compras continuam restritas a Dono/Gerente (`podeVerCusto`) e recebem a primeira página de insumos carregada pela página.

## Consequências

A tela fica alinhada ao padrão dos demais formulários e não depende de paginar a lista para achar um item. Em contrapartida, não há mais uma visão geral de todos os itens em tabela; consultas de conjunto completo continuam disponíveis nas rotas de API. Reverter exige restaurar a tabela e o botão "Gerenciar" no componente de estoque.

## Rastreabilidade

RF-801, RF-802, RF-804, RF-805. Spec, plano e tarefas em `docs/sdd/2026-12-03-estoque-formulario-abas/`; testes em `tests/integracao/estoque-insumos.test.ts`, `tests/integracao/estoque-produtos.test.ts` e `tests/e2e/estoque.spec.ts`.
