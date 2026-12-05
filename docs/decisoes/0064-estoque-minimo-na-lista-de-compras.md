# ADR 0064 — Estoque mínimo na lista de compras

A lista de compras do painel e a API do assistente usam o mesmo snapshot por período e critério de pendentes (RF-503, RF-504, issue #137).

Com o módulo ESTOQUE ativo, a necessidade de compra é o maior valor entre zero e a demanda acrescida de `EstoqueInsumo.qtdeMinima` menos o saldo atual. Insumos abaixo do mínimo entram mesmo sem demanda no período. A quantidade é arredondada por embalagem conforme o cálculo existente. Sem o módulo, o saldo e o mínimo são zero.

Esta regra complementa a ADR 0027 e vale para novas versões da lista. O assistente reabre snapshots existentes e registra o canal `ASSISTENTE` ao criar um snapshot.
