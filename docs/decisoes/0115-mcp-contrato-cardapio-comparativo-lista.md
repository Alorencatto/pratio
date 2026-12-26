# ADR 0115 — MCP: contrato, cardápio, comparativo, lista e atalhos (#233)

**Status** — aceita  
**Requisito** — #233 (RF-1301–RF-1308)  
**Data** — 2026-12-26

## Contexto

A revisão do MCP nativo encontrou texto ambíguo em `confirmarAoCriar`, tools de escrita visíveis para token só de leitura, pedido MCP indistinguível na lista e lacunas em relação ao painel (cardápio publicado, comparativo de preços e gerar lista). OAuth, foto, NFC-e e canal novo de pedido continuam fora.

## Decisões

| Tema | Escolha |
| --- | --- |
| `confirmarAoCriar` | O nome permanece. A descrição e a prévia dizem que o campo não grava e só define se o pedido nasce confirmado depois de `pratio_acao_confirmar` |
| `tools/list` | Token sem escopo `escrita` não recebe as tools de escrita. A chamada direta continua 403 |
| Origem do pedido | Canal segue `MANUAL` (ADR 0097). A lista, o kanban, o detalhe e o histórico mostram `via MCP` a partir do evento já gravado |
| Cardápio | `pratio_cardapio` lê o cardápio publicado da data no fuso do tenant, percorrendo `listarCardapios`. Não publica nem edita |
| Comparativo | `pratio_comparativo` reusa `listarComparativoDeMercado`. Não grava insumo nem histórico. Quem não vê custo recebe 403 |
| Lista | `pratio_lista_compras` continua só leitura. `pratio_lista_gerar` prepara e só grava em `pratio_acao_confirmar` |
| Atalhos | Prompts `como_esta_o_dia` e `fechar_este_pedido` |
| Endereço | A tela e a doc apontam só `/api/mcp`. Desligar o protótipo n8n fica com o dono |

## Consequências

- Contrato em [docs/integracoes/mcp.md](../integracoes/mcp.md).
- Sem mudança de schema Prisma e sem novo valor em `CanalPedido`.
