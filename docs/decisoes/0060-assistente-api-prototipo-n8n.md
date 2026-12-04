# 0060 — API do assistente (protótipo n8n, só leitura)

- Status: aceita
- Data: 2026-12-04
- Contexto: issue #130 (Fase 0/1). O n8n orquestra o chat (Telegram) e chama o Pratio por HTTP. Nenhuma regra de negócio, permissão ou tenant fica no n8n.
- Decisão:
  - Base ` /api/assistente/v1` autenticada por `X-Pratio-Assistente-Segredo` (env `PRATIO_ASSISTENTE_SEGREDO`, comparação em tempo constante) + identidade do canal (`X-Pratio-Canal`, `X-Pratio-Usuario-Canal`, `X-Pratio-Chat-Id`). Sem CSRF (server-to-server).
  - Models `CodigoVinculo` e `VinculoCanal` (canal genérico: Telegram/WhatsApp), com opt-in de resumo diário e revogação. O tenant e o papel vêm sempre do vínculo resolvido no Pratio.
  - Endpoints desta fase: vínculo + leituras (`hoje`, `pedidos`, `entregas`, `producao`, `estoque`, `alertas`, `margens`, `resumos-diarios`), reutilizando serviços existentes e `permissoes.ts`.
  - Painel: Configurações → Assistente (código, vínculos, resumo, revogação). Qualquer membro gera o próprio vínculo; só o Dono edita as outras abas.
  - Auditoria de cada chamada; rate limit por IP e por canal+usuário.
- Consequências:
  - Escrita, confirmação de ações e MCP ficam para fases seguintes.
  - O contrato HTTP desta ADR é a fonte para os workflows n8n já criados.
- Issue #130.
