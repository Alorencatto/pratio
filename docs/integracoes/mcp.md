# Integração MCP nativa do Pratio

Servidor MCP remoto do Pratio para clientes de IA (Claude, Codex, ChatGPT com MCP personalizado, etc.).

## Endpoint

- URL: `https://<domínio>/api/mcp`
- Transporte: Streamable HTTP
- Auth: `Authorization: Bearer <token>`
- Token: gerado em **Configurações → Assistente → Conectar IA (MCP)** (só Dono/Gerente)
- O valor em claro aparece **uma única vez** na criação; no banco só há o hash SHA-256
- Escopos padrão: `leitura` + `escrita`

## Setup rápido

**Codex**

```bash
export PRATIO_MCP_TOKEN='prt_mcp_…'
codex mcp add pratio --url https://<domínio>/api/mcp --bearer-token-env-var PRATIO_MCP_TOKEN
```

**Claude / HTTP:** URL do servidor + Bearer com o token.

## Tools de leitura

| Tool | Descrição |
| --- | --- |
| `pratio_resumo_hoje` | Resumo do dia (`data?` AAAA-MM-DD) |
| `pratio_pedidos` | Lista pedidos (`data?`, `de?`, `ate?`, `status?`, `cliente?`, `clienteId?`, `pagamento?`, `cursor?`) |
| `pratio_pedido_detalhe` | Detalhe por `numero` |
| `pratio_entregas` | Entregas do dia (`data?`) |
| `pratio_producao` | Produção (`inicio`, `fim?`) |
| `pratio_lista_compras` | Consulta a lista já existente (`dias?` ou `ate?`, `incluirPendentes?`) — não cria versão nova |
| `pratio_estoque` | Estoque (`busca?`, `abaixoDoMinimo?`, `cursor?`) |
| `pratio_alertas` | Alertas do negócio |
| `pratio_margens` | Margens (`inicio`, `fim?`, `produto?`) |
| `pratio_agenda` | Agenda do dia (`data?`) ou do mês (`mes` AAAA-MM); sem ambos usa hoje. O resumo curto do dia já vem em `pratio_resumo_hoje` |
| `pratio_clientes` | Busca clientes ativos (`busca?` nome/telefone, `cursor?`) — IDs para criar pedido |
| `pratio_produtos` | Busca produtos ativos (`busca?` nome, `cursor?`) — IDs para criar pedido |
| `pratio_fechamento` | Fechamento financeiro (`de`, `ate`) — Dono/Gerente e módulo Financeiro |
| `pratio_cmv` | CMV real × teórico (`de`, `ate`) — Dono/Gerente e módulo Financeiro |
| `pratio_cliente_pedidos` | Histórico de pedidos do cliente (`clienteId`, `cursor?`) |
| `pratio_pacotes_cliente` | Pacotes do cliente (`clienteId`, `status?`, `cursor?`) |
| `pratio_pacote_extrato` | Extrato do pacote (`pacoteId`, `clienteId?`) |
| `pratio_estoque_produtos` | Estoque de produtos prontos (`busca?`, `abaixoDoMinimo?`, `cursor?`) — módulo Estoque |
| `pratio_lotes` | Lotes e validade (`insumoId?` ou `produtoId?`; sem item, vence em até 7 dias) — módulo Estoque |
| `pratio_movimentacoes_insumo` | Movimentações do insumo (`insumoId`, `cursor?`) — módulo Estoque |
| `pratio_receitas` | Lista receitas (`busca?`, `cursor?`); custo só para quem vê custo |
| `pratio_receita` | Detalhe da receita (`id`); custo só para quem vê custo |
| `pratio_alergenicos` | Alérgênicos do produto (`produtoId`) — módulo Nutrição |
| `pratio_nutricao` | Cache nutricional (`id`, `tipo?` produto\|receita); não recalcula — módulo Nutrição |
| `pratio_compras` | Compras registradas (`cursor?`) — módulo Estoque e quem vê custo |
| `pratio_compra` | Detalhe da compra (`id`) — módulo Estoque e quem vê custo |
| `pratio_fornecedores` | Fornecedores (`busca?`, `cursor?`) — Dono/Gerente |
| `pratio_ordem_do_dia` | Ordem de produção do dia (`data?`) — módulo Estoque |
| `pratio_ordens_periodo` | Ordens do período (`inicio`, `fim?`) — módulo Estoque |
| `pratio_marcacoes_periodo` | Marcações leves do período (`inicio`, `fim?`) |
| `pratio_pix_pedido` | Texto Pix do saldo (`numero`) — só gera, não registra pagamento |
| `pratio_mensagem_pedido` | Texto da mensagem (`numero`, `evento`) — só gera, não envia WhatsApp |

## Tools de escrita (escopo `escrita`)

Fluxo em dois passos: **preparar** → **confirmar** (ou cancelar). Desfazer segue o prazo de 5 minutos do assistente (exceto criação de pedido).

| Tool | Descrição |
| --- | --- |
| `pratio_pedido_preparar` | Prévia de criação (`clienteId`, `itens[{produtoId,…}]`, `tipoEntrega`, `dataEntrega`, …). Sem desfazer após confirmar |
| `pratio_pedido_mudar_status` | Prévia de mudança de status (`numero`, `status`, `idempotencyKey?`). Não cancela pedido |
| `pratio_pedido_cancelar` | Prévia de cancelamento (`numero`, `motivo`, `idempotencyKey?`) |
| `pratio_pedido_registrar_pagamento` | Prévia de pagamento (`numero`, `metodo`, `valorCentavos` ou `valorReais`, `idempotencyKey?`) |
| `pratio_lista_marcar_comprado` | Prévia de marcação na lista (`itens`, `listaId?`) |
| `pratio_compra_ler_itens` | Cria rascunho a partir de itens JSON (sem foto) |
| `pratio_compra_preparar` | Prévia `COMPRA_REGISTRAR` (`rascunhoId`, …) |
| `pratio_acao_confirmar` | Confirma ação (`acaoId` ou `"ultima"`) |
| `pratio_acao_cancelar` | Descarta só a prévia pendente; não cancela o pedido |
| `pratio_acao_desfazer` | Desfaz executada (destrutiva; não vale para criação de pedido) |

Datas no fuso do negócio (padrão `America/Sao_Paulo`). Isolamento: `tenantId` e papel vêm só do token.

## Auditoria

Cada chamada autenticada grava `AuditLog` com entidade `AssistenteMcp`, `canal: "MCP"`, `origemCliente`, `tool`, `duracaoMs` e `status` (erros incluem `codigo`). Leituras MCP não consomem créditos do assistente e não duplicam auditoria `Assistente`. Ações confirmadas também geram auditoria de domínio e marca “via MCP” na timeline quando aplicável. Sem `idempotencyKey`, o preparo reusa um hash da intenção. `"ultima"` só vale quando há uma única prévia pendente.

## Dois MCPs (não confundir)

| | Nativo (usar no Codex) | n8n (protótipo) |
| --- | --- | --- |
| URL | `https://pratio.vercel.app/api/mcp` | webhook do workflow **Pratio · MCP Server (protótipo)** |
| Auth | Token por usuário (`prt_mcp_…`) | Um Bearer estático no workflow |
| Tenant | Vem do token | Conta única / vínculo Telegram |
| Status | Produção (RF-1301–1308) | Piloto; não desligado ainda |

## Fora deste documento

- OAuth 2.1 + PKCE (M0b)
- Foto/OCR e NFC-e no MCP
- Desligar o protótipo MCP do n8n
