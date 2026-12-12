# Integração MCP nativa do Pratio

Servidor MCP remoto do Pratio para clientes de IA (Claude, ChatGPT com MCP personalizado, etc.).

## Endpoint

- URL: `https://<domínio>/api/mcp`
- Transporte: Streamable HTTP
- Auth: `Authorization: Bearer <token>`
- Token: gerado em **Configurações → Assistente → Conectar IA (MCP)** (só Dono/Gerente)
- O valor em claro aparece **uma única vez** na criação; no banco só há o hash SHA-256

## Tools (somente leitura)

| Tool | Descrição |
| --- | --- |
| `pratio_resumo_hoje` | Resumo do dia (`data?` AAAA-MM-DD) |
| `pratio_pedidos` | Lista pedidos (`data?`, `status?`, `cliente?`) |
| `pratio_pedido_detalhe` | Detalhe por `numero` |
| `pratio_entregas` | Entregas do dia (`data?`) |
| `pratio_producao` | Produção (`inicio`, `fim?`) |
| `pratio_lista_compras` | Lista de compras (`dias?` ou `ate?`, `incluirPendentes?`) — pode gerar a lista se ainda não existir |
| `pratio_estoque` | Estoque (`busca?`, `abaixoDoMinimo?`) |
| `pratio_alertas` | Alertas do negócio |
| `pratio_margens` | Margens (`inicio`, `fim?`, `produto?`) |

Datas no fuso do negócio (padrão `America/Sao_Paulo`). Isolamento: `tenantId` e papel vêm só do token.

## Auditoria

Cada chamada autenticada grava `AuditLog` com entidade `AssistenteMcp`, `canal: "MCP"`, `origemCliente`, `tool`, `duracaoMs` e `status`. Leituras MCP não consomem créditos do assistente.

## Dois MCPs (não confundir)

| | Nativo (usar no Codex) | n8n (protótipo) |
| --- | --- | --- |
| URL | `https://pratio.vercel.app/api/mcp` | webhook do workflow **Pratio · MCP Server (protótipo)** |
| Auth | Token por usuário (`prt_mcp_…`) | Um Bearer estático no workflow |
| Tenant | Vem do token | Conta única / vínculo Telegram |
| Status | Produção (#187/#188) | Piloto; não desligado ainda |

## Fora deste documento

- OAuth 2.1 + PKCE (M0b)
- Tools de escrita (M2)
- Desligar o protótipo MCP do n8n
