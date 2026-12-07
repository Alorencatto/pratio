# 0081 — Pacotes pré-pagos com saldo de unidades

- **Status:** aceita (recomendações da #172; plano confirmável pelo dono do produto)
- **Data:** 2026-12-07
- **Escopo:** RF-415; issue [#172](https://github.com/Alorencatto/pratio/issues/172).

## Contexto

O modelo comercial mais comum da marmita fit é o pacote pré-pago (“10 marmitas”). O Pratio só tinha pagamento ligado a pedido e recorrência sem saldo. A proposta da #172 pediu decisões de produto (D1–D5) e registro do RF antes de codar.

## Decisão

1. **Unidade do saldo (D1):** unidades de produtos elegíveis, não crédito em reais.
2. **Elegibilidade (D2):** lista de produtos e/ou categorias no modelo de pacote; snapshot no `PacoteCliente`.
3. **Receita (D3):** reconhecimento no consumo. O pagamento do pacote é “recebido antecipado”; cada abatimento apropria o valor unitário no pedido (último consumo absorve o resto dos centavos). Margem e faturamento do pedido usam o valor apropriado.
4. **Validade (D4):** opcional em dias no modelo; alerta 7 dias antes; saldo vencido não abate e não expira sozinho sem o produtor ver o status.
5. **Assinatura (D5):** fora desta entrega; abatimento automático na recorrência fica para issue filha.
6. **Plano:** recurso do núcleo (todos os planos), sem módulo opcional nesta fatia. Reavaliar se virar diferencial pago.
7. **Papéis:** Dono/Gerente CRUD de modelos; Dono/Gerente/Atendente vendem e abatem; Cozinha/Entregador recebem 403 nas rotas de pacote e não veem valores.
8. **Pagamento:** `PagamentoPacote` separado de `Pagamento` do pedido, para não misturar saldo do pedido com venda de pacote.

## Consequências

- Models novos com `tenantId` e `@@unique([id, tenantId])` onde houver relação composta.
- `Pedido.pagoComPacoteCentavos` entra na derivação de `statusPagamento` junto com pagamentos confirmados.
- Cancelar pedido estorna consumos e devolve unidades (auditado).
- Financeiro do resumo distingue recebido antecipado de pacotes da receita reconhecida nos pedidos do período.
