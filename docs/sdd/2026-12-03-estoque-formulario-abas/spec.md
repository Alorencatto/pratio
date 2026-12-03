# Spec: Estoque no padrão de formulário, com autocomplete e abas

**RFs:** RF-801, RF-802, RF-804, RF-805
**Data:** 2026-12-03
**Status:** implementada

## Problema e resultado

A tela `/estoque` mistura uma tabela paginada, um campo de busca e um painel de gerenciamento inline. O resultado é diferente dos formulários de receitas e produtos: não há abas, a escolha do item depende de achar a linha na tabela e o painel de ações fica solto abaixo dela.

O resultado esperado é uma tela de estoque no mesmo padrão de formulário do painel do produtor: abas para separar item, movimentação, histórico e compras, com autocomplete para escolher o insumo ou produto pronto. Saldo, mínimo, movimentação, histórico e compras continuam com as regras e permissões atuais.

## Escopo

- Inclui:
  - Reorganizar `/estoque` em `PainelDeFormulario` com abas: Item, Movimentação, Histórico e Compras registradas.
  - Autocomplete com `Typeahead` do Astryx, consultando as rotas de estoque já existentes.
  - Alternância entre Insumos e Produtos prontos com `SegmentedControl`.
  - Manter as ações atuais: salvar mínimo, registrar movimentação, carregar mais histórico e registrar compra.
  - Ajustar o cenário E2E existente de estoque e cobrir a busca por nome nos testes de integração.
- Não inclui:
  - Novas regras de estoque, campos, migrations ou endpoints.
  - Tabela/visão geral paginada na tela (substituída pelo autocomplete).
  - Alterações no fluxo de compras, fornecedores, custos ou preço.
  - Redesenho específico de mobile; a responsividade continua vindo do painel e do shell.
  - Novos cenários E2E; apenas a atualização do cenário existente.

## Critérios de aceite

- Dado um insumo ativo, quando digito parte do nome no autocomplete, então vejo as opções do meu negócio e consigo selecioná-lo.
- Dado um item selecionado, quando salvo o mínimo, então o valor é persistido e o resumo/situação é atualizado.
- Dado um item selecionado, quando registro uma movimentação, então o saldo e o histórico são atualizados com mensagem de sucesso.
- Dado um item selecionado, quando abro Histórico, então vejo as movimentações paginadas e posso carregar mais.
- Dado Dono ou Gerente com permissão de custo, quando abro Compras registradas, então consigo registrar uma compra; Cozinha não vê a aba.
- Dado outro tenant, quando busco no autocomplete, então nenhum item alheio aparece.
- Dado que alterno Insumos/Produtos prontos, então seleção, histórico e mensagens são reiniciados e a rota correta é usada.

## Regras e riscos

- Permissões/tenant: `tenantId` exclusivamente da sessão; leituras e escritas continuam via `exigirEstoqueNaApi` e `prismaDoTenant`.
- Permissões: `PAPEIS_DE_ESTOQUE`; compras continuam restritas a `podeVerCusto` (Dono/Gerente).
- Decisão de UI: usar `Typeahead` em vez de `Selector hasSearch` porque a lista de itens pode crescer; a busca usa `GET /api/v1/estoque/insumos?busca=` e `GET /api/v1/estoque/produtos?busca=`.
- Risco: o E2E existente depende da tabela e do botão "Gerenciar"; será atualizado para abas e autocomplete.
- Risco: a aba de compras continua recebendo apenas a primeira página de insumos, como antes; ampliar essa lista não faz parte deste escopo.
