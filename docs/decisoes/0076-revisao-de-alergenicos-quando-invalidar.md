# 0076 — Revisão de alergênicos: quando invalidar

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-212 (RF-211 pelo bloqueio da etiqueta)
- **Issue:** #159

## Contexto

Salvar o produto invalidava a revisão humana de alergênicos sempre que quantidade, unidade ou ordem mudavam. Ajustes de gramas (caso comum) pediam revisar os 11 alergênicos de novo e bloqueavam a etiqueta. Editar uma receita usada pelo produto, porém, não invalidava nada.

## Decisão

1. **R1 — quantidade não invalida.** A assinatura de alergênicos do produto considera só o conjunto de `insumoId`/`receitaId`. Mudar quantidade, unidade ou ordem mantém `REVISADO`. A nutrição continua invalidando quando as proporções mudam (`assinaturaDaComposicaoComQuantidades`).
2. **R5 — receita dispara.** Ao alterar o conjunto de itens de uma receita (insumo/sub-receita), os produtos que a usam (direto ou via sub-receita) passam a `PENDENTE`.
3. **#161 implementa o recálculo e a comparação do insumo.** Ao salvar a declaração de um insumo, os produtos afetados são recalculados e só voltam a `PENDENTE` quando a nova derivação traz um estado mais forte do que o produtor já revisou. Abrir a revisão já preenchida, auditar `REVISAO_MANTIDA`/`REVISAO_INVALIDADA` e os demais itens de R2–R4/R6 continuam pendentes.
4. **Fail-safe de completude (#161).** Um insumo só conta como declarado quando tem as 11 chaves e nenhuma delas está em `DESCONHECIDO`. Componente incompleto mantém a derivação do produto em `PENDENTE`, mesmo que as chaves preenchidas sugiram ausência.
5. O Pratio continua auxílio; o produtor responde pelo rótulo (ADR 0037; RDC 727/2022).

## Consequências

- `assinaturaDaComposicaoDoProduto` deixa de incluir quantidade/unidade.
- `marcarAlergenicosDesatualizadosPorReceitas` entra em `gravarReceita` quando o conjunto de itens muda.
- `sobrescreverAlergenicosDoInsumo` recalcula e compara dentro da mesma transação (`recalcularAlergenicosPorInsumos`), em vez de só marcar pendente.
- ADR numerada 0076 (0073 já usada por ordens do período).
