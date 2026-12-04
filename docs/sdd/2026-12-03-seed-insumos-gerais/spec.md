# Spec: seed de insumos gerais

**RFs:** RF-101–105, RF-201–204, RF-209, RF-212 (dados de demonstração)
**Data:** 2026-12-03
**Status:** pronta

## Problema e resultado

O `pnpm db:seed` cria apenas o catálogo de refeições do tenant Salgados do Bruno. Quem testa doceria, padaria ou outro tipo de operação não tem um catálogo neutro para começar.

Resultado: um comando separado, `pnpm db:seed:geral`, cria o tenant **Cozinha Demo** com matérias-primas comuns a qualquer cozinha, estoque inicial, duas receitas e dois produtos prontos.

## Escopo

- Inclui:
  - Tenant demo dedicado (`demo@pratio.local`, slug `cozinha-demo`, tipo `OUTRO`), com módulos `NUTRICAO` e `ESTOQUE` ativos.
  - 35 insumos gerais com categoria, fornecedor, embalagem/preço, fatores, estoque mínimo, alergênicos e nutrição por 100 g, incluindo arroz, feijão, frango, acém, tilápia, macarrão e legumes.
  - Compra inicial idempotente com movimentações de estoque.
  - Receitas “Massa básica de bolo” e “Brigadeiro tradicional”.
  - Produtos “Bolo caseiro” e “Brigadeiro”.
- Não inclui:
  - Alterar o `pnpm db:seed` existente ou o seed de refeições.
  - Dados da TACO (bloqueados pelo ADR 0036).

## Critérios de aceite

- Dado o banco vazio, quando rodo `pnpm db:seed:geral`, então o tenant Cozinha Demo existe com 35 insumos, 2 receitas, 2 produtos, 1 compra e 35 movimentações.
- Dado que rodo o comando duas vezes, então não há duplicação de insumos, receitas, produtos, compra ou movimentações.
- Dado o produto “Bolo caseiro”, quando abro a nutrição, então o cálculo está `COMPLETO` e tem valores por porção e por 100 g.
- Dado o login `demo@pratio.local`, então consigo acessar apenas o tenant Cozinha Demo.

## Regras e riscos

- Permissões/tenant: todos os dados usam o `tenantId` do tenant demo; isolamento igual aos demais tenants.
- Decisões ou dependências: valores nutricionais da USDA FoodData Central (ADR 0047); cálculo pelos serviços existentes, sem valores de custo/nutrição fixos nos produtos.
- Risco: itens de embalagem usam unidade `UN` e não entram na composição dos produtos, porque o cálculo nutricional exige peso por unidade para `UN`.
