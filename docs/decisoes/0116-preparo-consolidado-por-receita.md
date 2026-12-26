# 0116 — Preparo consolidado por receita, com fornadas

- **Status:** aceita
- **Data:** 2026-12-26
- **RFs:** RF-502, RF-503, RF-511
- **Issue:** #198

## Contexto

A explosão de insumos devolve só insumos. Quem produz planeja por receita-base (massa, molho, cobertura) e precisa saber quanto fazer no dia ou na semana, quantas fornadas isso dá e quanto sobra. A ficha escalada de F1 (#194) já mostra o preparo por produto; faltava a visão consolidada.

## Decisão

1. `consolidarPreparo` soma, para a produção do período, a quantidade necessária de cada receita e sub-receita na unidade de rendimento, o rendimento útil (já com a perda), as fornadas (`ceil(quantidade / rendimento útil)`) e a sobra. Receita compartilhada entra uma vez. Sub-receita segue o mesmo nível da explosão (profundidade 1). Sem schema novo e sem campo de custo.
2. A tela de Produção ganha a visão **Por receita**, ao lado de Por dia e Por produto, para o período já existente (dia, semana ou até 31 dias).
3. A folha impressa e o modo foco mostram o mesmo bloco, sem custo. A Cozinha recebe a lista igual à do Dono e do Gerente.
4. A soma dos insumos das receitas consolidadas, mais os insumos diretos do produto, fecha com a explosão atual.

## Numeração

A `main` termina em ADR 0115 / D127. Esta entrega usa ADR 0116 e D128.

## Consequências

- D128 na seção 19.
- #199, #201, #202 e #204 passam a ter a lista de preparo por receita como base.
