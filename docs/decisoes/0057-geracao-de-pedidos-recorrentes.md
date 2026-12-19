# ADR 0057 — Geração de pedidos recorrentes

RF-411 usa o cron diário protegido do projeto. A execução considera o fuso do negócio e abre a geração nas 24 horas que antecedem o prazo de corte. Pedidos nascem pendentes com preço vigente e usam o fluxo de pedido normal.

A chave de idempotência combina a assinatura e a data da entrega. Pedido, avanço da agenda e histórico são gravados juntos. O histórico registra as decisões do produtor, ocorrências, bloqueios e itens omitidos. A equipe consulta os avisos em Recorrências. Um bloqueio do plano permite nova tentativa antes do prazo.

O cadastro e a retomada já pulam a ocorrência cujo prazo passou e avisam a primeira data válida ([ADR 0102](0102-recorrencia-prazo-e-rastro-do-cron.md)). A janela de 24 horas não muda.
