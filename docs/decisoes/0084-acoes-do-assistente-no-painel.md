# ADR 0084 — Ações do assistente no painel (#179)

O Dono precisa ver no painel o que o bot confirmou no chat e desfazer sem depender do Telegram. As ações já vivem em `AcaoAssistente` (ADRs 0066/0071/0072/0083); esta entrega só expõe listagem, detalhe e desfazer com sessão do painel.

## Decisões (D1–D3)

| # | Escolha |
| --- | --- |
| D1 | Configurações → Assistente, aba **Ações** (junto de Vínculos e Uso) |
| D2 | Desfazer no painel = mesmas regras e prazo de 5 minutos do chat |
| D3 | Dono/Gerente veem todas; demais membros só as próprias |

## Contrato HTTP (painel)

Auth: cookie de sessão + CSRF (`rota`). Tenant e ator só da sessão.

### `GET /api/v1/assistente/acoes`

Query: `de`, `ate` (AAAA-MM-DD), `userId`, `tipo`, `status` (`PENDENTE` \| `EXECUTADA` \| `CANCELADA` \| `DESFEITA` \| `FALHOU` \| `EXPIRADA`), `cursor`, `limite` (padrão 15).

Resposta: `{ membros, itens, proximoCursor }`. Cada item traz textos de prévia/resultado, link para pedido/lista/compra, `podeDesfazer` e `desfazerAte`.

### `POST /api/v1/assistente/acoes/[id]/desfazer`

Sem corpo. Reverte o efeito com o mesmo núcleo do chat; grava auditoria com `origem: "PAINEL"` e marca a ação como desfeita (painel). Recusa: 403 (papel/visão), 404 (outro tenant/inexistente), 409 (prazo/estado).

## Timeline

Eventos de pedido gerados pelo assistente (status e pagamento) recebem `via Telegram (nome)` na descrição. Lista de compras registra a marca no `AuditLog`.

## Fora

Histórico de mensagens no painel, prazo maior no painel, notificação a cada ação, exportação.
