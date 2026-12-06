# 0071 — Status do pedido confirmado no assistente

A mudança de status operacional do pedido (RF-403) segue a mesma intenção persistida da marcação de compras (ADR 0066): prévia, cinco minutos, chave de idempotência e confirmação no chat privado. O n8n só chama `POST /api/assistente/v1/acoes`; a transição, o estoque e a entrega continuam em `transicionarStatus`.

O destino aceito é o do painel (`PENDENTE` até `ENTREGUE`). Cancelamento fica no painel porque exige motivo. Quem pode mudar status no painel pode preparar e confirmar pelo vínculo. A reversão, em até cinco minutos, só ocorre se o pedido ainda estiver no status confirmado. `PEDIDO_ENTREGAR` continua válido e vira entrega, para o fluxo já publicado.
