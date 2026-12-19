# ADR 0090 — MCP nativo: token por usuário e auditoria de origem

**Status** — aceita  
**Requisito** — #187 (RF-1301), #188 (RF-1302)  
**Data** — 2026-12-12

## Contexto

O protótipo MCP no n8n usa um Bearer estático por workflow e não distingue tenant, usuário nem cliente de IA. A API `/api/assistente/v1` só aceita Telegram/WhatsApp via vínculo de canal. O produtor precisa plugar o Pratio no próprio Claude/ChatGPT com autenticação e rastreio.

## Decisões

| Tema | Escolha |
| --- | --- |
| Transporte | Endpoint nativo `POST/GET /api/mcp` com Streamable HTTP via `mcp-handler` + `@modelcontextprotocol/server` |
| Auth | Token Bearer por usuário (`prt_mcp_…`); só hash SHA-256 no banco (`TokenAssistente`); Dono/Gerente |
| Canal | Novo valor `MCP` em `CanalAssistente`; origem `assistente_mcp` (nunca mascarar como telegram) |
| Contexto | `ContextoConsultaAssistente` aceita `tokenId` sem `vinculoId`; escrita continua exigindo vínculo |
| Auditoria | Uma linha `AssistenteMcp` por chamada com `tokenId`, `origemCliente`, `tool`, `duracaoMs`, `status` |
| Rate limit | Postgres (`RateLimitJanela`) por IP e por token |
| Créditos | Leituras MCP **não** consomem créditos do assistente (ADR 0085) |
| Catálogo M1 | Nove tools read-only reaproveitando `consultas.ts` / `listas-compras.ts` |
| Resources | Não nesta fatia; as tools cobrem resumo e estoque crítico |
| Fora | OAuth 2.1 (M0b), escrita (M2), fluxos assistidos (M3), desligar n8n |

## Consequências

- Tela Configurações → Assistente → Conectar IA (MCP).
- Contrato em [docs/integracoes/mcp.md](../integracoes/mcp.md).
- Gerente vê/revoga só os próprios tokens; Dono vê todos.

## Complemento (2026-12-12)

Validação de `Origin` só em **localhost** (DNS rebinding). Em `pratio.vercel.app` e outros hosts públicos, Origin estranho (Codex/Claude/ChatGPT) **não** gera 403 — a autenticação é o Bearer.

`origemCliente` prioriza `params.clientInfo` do JSON-RPC `initialize` (lido via `request.clone()`), depois `User-Agent`, depois `"desconhecida"`.

## Complemento M2 / agenda / compra / UX (2026-12-12)

| Tema | Escolha |
| --- | --- |
| Escrita | Contexto sintético: `vinculoId`/`usuarioCanal` = `tokenId`, `chatId` = `mcp:${tokenId}`; **sem** `VinculoCanal` e **sem** migration (`AcaoAssistente.vinculoId` já é string livre) |
| Escopos | Tokens novos nascem com `["leitura","escrita"]`; tools de escrita chamam `exigirEscopoEscrita` |
| Identidade | `acoes-nucleo` valida MCP e exige `TokenAssistente` ativo + membership (pula lookup de vínculo) |
| Agenda | `pratio_agenda` → `consultaAgenda` (dia ou mês); `pratio_resumo_hoje` continua sendo o resumo |
| Compra | JSON → `lerCompraPorItens` → `COMPRA_REGISTRAR` → `pratio_acao_confirmar` (sem foto/NFC-e nesta fatia) |
| UX | Snippets Codex/Claude, prompts, lista de tools e GET `tokens-mcp/uso` (AuditLog `AssistenteMcp`) |

## Complemento criar pedido (RF-1307)

| Tema | Escolha |
| --- | --- |
| Identificação | Só `clienteId` / `produtoId`; busca via `pratio_clientes` e `pratio_produtos` |
| Fluxo | `pratio_pedido_preparar` → `PEDIDO_CRIAR` → `pratio_acao_confirmar` (mesmo padrão M2) |
| Desfazer | Não; cancelamento com motivo passou a existir no MCP (#212 / ADR 0097) |
| Canal do pedido | `MANUAL` (igual painel); marca “via MCP” no resultado da ação |

## Complemento #207 — timeout na preparação e idempotência na confirmação (2026-12-18)

| Tema | Escolha |
| --- | --- |
| Causa-raiz do timeout | Em produção o adapter `pg` usa `max: 1`. `prepararAcao` segura uma interactive transaction; `conferirAgendaDoPedido` sem reutilizar o `tx` pedia outra conexão e a transação expirava (~5 s, P2028). |
| Correção | Agenda (e leituras internas) recebem o `tx` da ação; não aumentar o timeout da transação. |
| Idempotência do preparo | `mesmaIntencaoDaAcao` para `PEDIDO_CRIAR` compara campos estruturalmente (JSON do Postgres pode reordenar chaves). |
| Confirmação | `criarPedido` com `chaveIdempotencia = assistente:acao:{acaoId}`; update condicional `PENDENTE→EXECUTADA`. Retry/concorrência reusam o mesmo pedido. |
| Observabilidade | P2028 vira `TRANSACAO_EXPIRADA` (503) com diagnóstico `codigo`+`duracaoMs`, sem tokens nem connection string. |

## Complemento RF-1308 — catálogo de leitura expandida (#213)

Tools de leitura novas reaproveitam services do painel, com papéis e módulos do token. Detalhe no [ADR 0098](0098-mcp-catalogo-leitura-expandida.md).
