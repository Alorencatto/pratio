# 0118 — Custo e margem realizados por ordem e por produto

- **Status:** aceita
- **Data:** 2026-12-26
- **RFs:** RF-205, RF-902, RF-908
- **Issue:** #205

## Contexto

O CMV real × teórico (#189) compara o período e o insumo, mas o produtor não via o custo nem a margem daquela produção. A issue pede o custo realizado da ordem a partir dos movimentos, das perdas e do preço de compra do lote.

## Decisão

1. **Custo do lote:** se `LoteEstoque.compraItemId` aponta para um item recebido, o custo unitário é `precoRecebidoCentavos / quantidadeRecebida` (ou o preço e a quantidade lançados). Sem compra, usa o custo cadastrado do insumo e sinaliza o produto/ordem.
2. **CMV real do período (RF-908):** passa a valorar cada saída pelo custo do lote, para a soma dos custos realizados das ordens fechar com o CMV real (tolerância de 1 centavo). O CMV teórico continua sendo o custo direto dos pedidos.
3. **Ordem:** entram movimentos `PRODUCAO` e `AJUSTE` com `ordemProducaoId`, mais perdas do mesmo dia civil. Saídas manuais e ajustes sem ordem ficam no residual.
4. **Produto:** o custo da ordem é rateado pelo consumo congelado. A margem realizada troca o custo de insumos/embalagem pelo realizado e mantém mão de obra e indiretos planejados. Sem produção no mês corrente, a lista mostra "—".
5. **Causas do desvio:** perda, preço de compra diferente do cadastro, rendimento real ≠ esperado (> 1%) e consumo diferente da ficha.
6. **Papéis:** Dono e Gerente veem. Cozinha não recebe campo de custo na lista de produtos nem no financeiro.

## Numeração

A `main` termina em ADR 0117 / D129. Esta entrega usa ADR 0118 e D130.

## Consequências

- Sem tabela nova. Cálculo em `lib/domain/custo-realizado.ts` e `lib/services/custo-realizado.ts`.
- Lista de produtos e Financeiro ganham Margem planejada e Margem realizada.
- O texto do CMV deixa de dizer que o real usa o `c_i` implícito do teórico.
- D130 na seção 19. D107 passa a apontar o custo do lote.
