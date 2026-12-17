# 0093 — Ficha escalada e modo de preparo na produção

- **Status:** aceita
- **Data:** 2026-12-17
- **RFs:** RF-502, RF-511
- **Issue:** #194

## Contexto

A gaveta de ficha do modo foco mostrava só a quantidade por unidade; o modo de preparo e o tempo da receita eram gravados, mas nunca apareciam na produção. A folha impressa também não levava ficha. A cozinha refazia a conta e abria outra tela para ver o preparo.

## Decisão

1. `projetarFichasTecnicas` passa a incluir `preparos` (receita e sub-receitas, uma vez cada, só quando há tempo ou modo de preparo preenchido). A projeção continua sem nenhum campo de custo — a Cozinha recebe a mesma ficha do Dono/Gerente.
2. A gaveta do modo foco, o painel do quadro e a folha impressa mostram o total de cada insumo para a quantidade planejada do dia.
3. A folha impressa (`/producao/imprimir?incluirPreparo=true`) ganha a opção **Incluir preparo**; o modo de preparo sai por padrão para manter a folha compacta em A4.
4. O texto de preparo respeita quebras de linha (`whitespace-pre-line`).

## Consequências

- Sem mudança de schema: usa `Receita.modoPreparo` e `Receita.tempoPreparoMin` já existentes.
- A folha carrega `fichasTecnicas` de `obterProducaoCompleta`; a montagem continua pura em `lib/domain/producao-impressao.ts`.
- Libera #198, #201 e #202, que também precisam da ficha na bancada.
