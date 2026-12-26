# 0117 — Fichas dos pedidos ao lado das compras do período

- **Status:** aceita
- **Data:** 2026-12-26
- **RFs:** #231 (leitura de compra no Financeiro; CMV permanece RF-908)
- **Issue:** #231

## Contexto

O CMV da #189 responde o que saiu da despensa. O dono ainda precisava ver, no mesmo período do Financeiro, quanto as fichas dos pedidos pediam de cada insumo e quanto chegou nas compras recebidas.

## Decisão

1. O bloco **Fichas e compras do período** entra em `/financeiro`, abaixo do CMV, sem alterar `calcularCmv` nem os números da #189.
2. Pedidos iguais aos do CMV teórico: `dataEntrega` no período e status fora de `PENDENTE`/`CANCELADO`. A quantidade de cada insumo vem da mesma explosão das fichas.
3. O valor da ficha usa o custo por unidade vigente em `InsumoPrecoHistorico` no `createdAt` do pedido; sem histórico anterior, o cadastro atual. O pedido não grava custo por insumo.
4. Comprado soma `quantidadeRecebida` e `precoRecebidoCentavos` das compras `RECEBIDA` ou `DIVERGENTE` com `data` no período. `LANCADA` e `CANCELADA` ficam de fora. Preço de mercado (#224) não entra.
5. Diferença = comprado − pedido pela ficha. Totais em reais somam os insumos; o CMV teórico não é somado de novo.
6. Sem módulo Estoque, o lado das fichas aparece, o lado da compra fica vazio (`null`, nunca `R$ 0,00`) e a tela explica que a compra depende do estoque.
7. Insumo só na ficha: quantidade comprada vazia. Insumo só na compra: lado da ficha vazio.
8. Dono e Gerente com Financeiro veem o bloco. Cozinha continua sem a tela. A leitura não grava `Insumo` nem `InsumoPrecoHistorico`.

## Numeração

A `main` termina em ADR 0116 / D128. Esta entrega usa ADR 0117 e D129.

## Consequências

- Nova rota `GET /api/v1/financeiro/compras-fichas`.
- Sem tabela nova e sem recálculo de CMV real.
- D129 na seção 19.
