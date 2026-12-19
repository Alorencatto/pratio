# ADR 0097 — MCP: pool, paginação, cancelamento e contrato (#212)

**Status** — aceita  
**Requisito** — #212 (RF-1301–RF-1307)  
**Data** — 2026-12-19

## Contexto

A revisão da camada MCP após o #207 encontrou o mesmo deadlock de pool `max: 1` em outros caminhos, lacunas de consulta e a falta de cancelamento de pedido. Autenticação Bearer/OAuth permanece fora de escopo.

## Decisões

| Tema | Escolha |
| --- | --- |
| Pool | Leituras/escritas internas de `pratio_compra_preparar` e `validarAprovacao` reutilizam o `tx` da transação em curso |
| Cancelar pedido | Tool dedicada `pratio_pedido_cancelar` (preparar → confirmar), com motivo, papéis de `POST .../cancelar` e regras de estoque/pacote/iFood. `pratio_acao_cancelar` só descarta prévia |
| Lista de compras MCP | Somente leitura: abre snapshot existente, nunca gera versão |
| Desconto em `pratio_pedido_preparar` | Permanece (já entregue no RF-1307); a #130 deixava desconto fora da v1 do chat, não do MCP atual |
| Canal do pedido MCP | Continua `MANUAL`, com marca “via MCP”; enum novo exigiria migration sem ganho imediato |
| Auditoria de leitura MCP | Só `AssistenteMcp`; o canal de chat mantém `Assistente`. `ultimoUsoEm` atualiza no máximo a cada 60 s ou quando a origem muda |
| Retry sem chave | Hash estável da intenção (`:auto:`); `"ultima"` exige uma única prévia pendente |
| Dinheiro | Pagamento aceita `valorCentavos`; `valorReais` permanece por compatibilidade |

## Consequências

- Contrato em [docs/integracoes/mcp.md](../integracoes/mcp.md).
- Sem mudança de schema Prisma.
