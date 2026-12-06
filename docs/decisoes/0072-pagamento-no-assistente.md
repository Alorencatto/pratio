# 0072 — Pagamento do pedido confirmado no assistente

O registro de pagamento (RF-404) no chat segue a intenção persistida das ADRs 0066 e 0071: prévia, cinco minutos, chave de idempotência e confirmação no chat privado. O valor chega em reais e o Pratio grava centavos. Os papéis são os do painel (`DONO`, `GERENTE`, `ATENDENTE`).

A confirmação reutiliza o núcleo de `registrarPagamento`. A reversão estorna o pagamento criado, só para `DONO` e `GERENTE`, e só se o pagamento ainda estiver confirmado. Atendente confirma, mas não desfaz.
