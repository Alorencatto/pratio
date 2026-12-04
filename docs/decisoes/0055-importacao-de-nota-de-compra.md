# ADR 0055 — Importação de nota de compra por foto

- Status: aceita
- Data: 2026-12-04

## Contexto

RF-806 (Fase 3) pede entrada de estoque a partir da foto de uma nota ou cupom de supermercado. Já existem OCR de rótulo e importação assistida de insumos via OpenRouter, com limite mensal e revisão humana.

## Decisão

A leitura usa visão multimodal (`IMPORTACAO_NOTA`) e devolve só proposta: estabelecimento, data e até 50 itens. A foto não é gravada (`comprovanteUrl` permanece sem uso). Na revisão, o operador vincula a um insumo ativo ou cadastra um novo com o mínimo do schema de insumo. A confirmação cria os insumos novos e chama `registrarCompra` (ADR 0024), sem outro caminho de saldo. Papéis: Dono e Gerente, com módulo ESTOQUE ativo.

## Consequências

A entrada no estoque continua transacional e idempotente pela compra. Insumos criados antes de uma falha na compra permanecem e podem ser reutilizados na nova tentativa. Qualidade da leitura depende do provedor de visão e da legibilidade da foto.

## Rastreabilidade

RF-806. `POST /api/v1/ia/importar-nota`, `POST /api/v1/compras/por-nota`, `lib/domain/nota-de-compra.ts`, `components/estoque/importacao-de-nota.tsx`.
