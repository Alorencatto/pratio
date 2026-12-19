# ADR 0098 — MCP: catálogo de leitura expandida (#213, RF-1308)

**Status** — aceita  
**Requisito** — #213 (RF-1308)  
**Data** — 2026-12-19

## Contexto

O MCP nativo já cobre RF-1301–RF-1307. A issue 213 mapeou expansão de tools, Resources e Prompts. Esta fatia entrega só as leituras com service pronto na `main`. Autenticação Bearer, escrita nova, OCR/NFC-e, Resources e Prompts ficam de fora.

## Decisões

| Tema | Escolha |
| --- | --- |
| Catálogo | Tools `pratio_*` de leitura, `readOnlyHint`, reusando os services do painel |
| Tenant e papel | Só do token; isolamento por `prismaDoTenant` |
| Módulos | `ContextoMcp.modulos` vem dos módulos ativos na autenticação; tools de Financeiro, Estoque e Nutrição recusam módulo desligado |
| Custo | Receitas usam `podeVerCusto`; compras exigem Estoque e custo |
| Produção | `pratio_producao` segue a necessidade planejada; ordem do dia, ordens e marcações são tools à parte |
| Cobrança | `pratio_pix_pedido` e `pratio_mensagem_pedido` só geram texto; não registram pagamento nem enviam WhatsApp |
| Nutrição | Lê o cache; não recalcula |
| Fora | OAuth, escrita `preparar → confirmar`, foto/NFC-e, Resources, Prompts, contas a receber, desligar n8n |

## Consequências

- Contrato em [docs/integracoes/mcp.md](../integracoes/mcp.md).
- Complemento no [ADR 0090](0090-mcp-nativo-token-e-auditoria-de-origem.md).
- Sem mudança de schema Prisma.
