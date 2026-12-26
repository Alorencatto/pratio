# 0091 — CMV real × teórico no período

- **Status:** aceita
- **Data:** 2026-12-12
- **RFs:** RF-908
- **Issue:** #189 (fatia B1 da #126)
- **Nota de numeração:** a issue #187 reserva a ADR 0090; esta entrega usa **0091**.

## Contexto

O painel financeiro já mostra custo e margem teóricos (snapshot do pedido). O produtor não via quanto de insumo realmente saiu do estoque (perda, porcionamento, ajuste), então a margem podia parecer melhor do que a real.

## Decisão

1. **CMV teórico** = Σ `Pedido.custoDiretoCentavos` dos pedidos do período (`pedidosDoPeriodo`: `dataEntrega` em `[de, ate]`, `status notIn [PENDENTE, CANCELADO]`). Bate com o “Custo direto” do fechamento (RF-906). Não usa `custoTotalCentavos` (inclui indireto).
2. **CMV real** = consumo de insumos pelas movimentações (`tipoItem = INSUMO`, `delta = saldoAtual − saldoAnterior < 0`, tipos `PRODUCAO|SAIDA|PERDA|AJUSTE`), arredondado em centavos só no total (`ROUND_HALF_UP`). Quantidade sempre por `saldoAnterior − saldoAtual` (baixa multi-lote). A partir do #205 ([ADR 0118](0118-custo-e-margem-realizados.md)), cada linha é valorada pelo custo de compra do lote; sem compra, pelo custo cadastrado. O `c_i` implícito permanece no domínio de comparação por quantidade quando não há lote.
3. **Compras** (`RECEBIDA`/`DIVERGENTE`) aparecem só como informação complementar; não são o CMV real.
4. Sem módulo ESTOQUE ou sem saída de insumo: teórico normal, `real: null` + motivo, desvio `null` (“—”), nunca `R$ 0,00`.
5. Instantes (`MovimentacaoEstoque.createdAt`) filtrados pelo dia civil no fuso do tenant.

## Consequências

- API `GET /api/v1/financeiro/cmv` e bloco na página `/financeiro`.
- Domínio puro em `lib/domain/cmv.ts`; serviço em `lib/services/cmv.ts`.
