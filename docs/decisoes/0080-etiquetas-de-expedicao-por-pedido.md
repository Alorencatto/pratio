# ADR 0080 · Etiquetas de expedição por pedido

- **Status:** aceita em 2026-12-07.
- **Escopo:** RF-506, [issue #171](https://github.com/Alorencatto/pratio/issues/171).

As etiquetas de expedição usam o número do pedido, o cliente, a data e a janela, o endereço salvo em entregas, os itens com suas quantidades e as observações. A impressão reaproveita a marca e o logo do negócio e está disponível sem o módulo Nutrição.

A térmica usa uma etiqueta de 80 × 80 mm por página. O A4 usa até seis etiquetas por folha, com marcas de corte. As continuações repetem o número do pedido e usam numeração sequencial. O limite de 100 no lote conta todas as continuações.

O negócio pode ocultar o pagamento em Configurações › Etiquetas. A opção vem ligada e imprime «Pago» ou o valor que falta cobrar, descontando pagamentos confirmados. A opção é armazenada em `Tenant.mostrarPagamentoNaEtiqueta`.

Pedidos cancelados são excluídos. A data padrão do lote é hoje no fuso do negócio, com ordenação por início da janela, ordem de rota e número do pedido. Entregadores só imprimem pedidos de hoje com entrega atribuída à sua associação ao negócio.
