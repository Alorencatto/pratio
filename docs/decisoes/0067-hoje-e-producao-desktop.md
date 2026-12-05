# 0067 — Hoje e Produção com o desktop como referência

- **Status:** aceita
- **Data:** 2026-12-05
- **RFs:** RF-501, RF-502, RF-503, RF-504
- **Pedido do dono:** assumir o desktop como referência nestas duas telas, estendendo a ADR 0038; o celular continua em uma coluna.

## Contexto

A ADR 0038 já definiu o desktop como referência nos formulários de produto, receita e pedido. O restante do backoffice, inclusive Hoje e Produção, seguia mobile-first (§12.1 e §21.5). No computador, essas duas telas ficam em uma coluna estreita, sem panorama da operação.

## Decisão

1. **Escopo:** só `/hoje` e `/producao` (e a rota de modo foco, quando existir). O restante do backoffice, a navegação inferior e o FAB no celular continuam como estão até nova decisão.
2. **Referência:** desktop (1280–1440 px). Abaixo de 1024 px, uma coluna na mesma ordem de leitura, sem regressão no celular. No shell do celular, os alvos de toque continuam com 44 px.
3. **Layout:** a decisão de colunas é de CSS, não de `useMediaQuery` (como na ADR 0038).
4. **Registro:** esta ADR formaliza a decisão D90. Os RF-509 a RF-512 e as decisões D90 a D93 entram no `docs/produto-saas.md` na mesma PR, se esta for a primeira entre a #143 e a #144.

## Consequências

- Hoje e Produção passam a ter o mesmo tipo de exceção da ADR 0038: desktop como referência, celular em uma coluna.
- A ADR 0038 permanece válida para os formulários; o recorte dela não muda.
