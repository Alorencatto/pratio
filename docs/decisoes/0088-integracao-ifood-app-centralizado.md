# ADR 0088 — Integração iFood como app centralizado

**Status** — aceita  
**Requisito** — #128 (canal externo iFood; Fase 1 + Fase 2)  
**Data** — 2026-12-12

## Contexto

O Pratio é gestão interna (ADR 0059). Pedidos entram por canais externos. A issue #128 especifica o iFood como primeiro canal de marketplace: pedidos alimentam kanban, produção, estoque e financeiro com taxas do canal.

## Decisões

| Tema | Escolha |
| --- | --- |
| Modelo de app | **Centralizado** (CNPJ do Pratio, categoria PDV); produtores autorizam lojas; sem credencial iFood por tenant |
| Eventos | Webhook HMAC (`X-IFood-Signature`) + polling de reserva a cada 5 min (n8n no piloto) |
| Vínculo | `ConexaoCanalVenda` (`merchantIdExterno` → tenant); no piloto, superAdmin vincula no `/admin` |
| Persistência | `PedidoExterno` (payload bruto), `MapeamentoItemExterno`, `PedidoTaxaCanal` discriminadas; `CredencialPlataforma` global para o token OAuth |
| Pedido | `canal = IFOOD`, `idExterno`, `chaveIdempotencia = ifood:{orderId}`; itens sem mapeamento em `itensExternosPendentes` |
| Margem | `taxasCanalCentavos` entra em `margemDoPedido` / `calcularMargensFinanceiras` |
| Limite/capacidade | Pedido iFood **sempre entra** (já foi vendido) e gera aviso ao Dono |
| Fase 2 | Ações outbound (`confirm` etc.); status Pratio só muda com o evento correspondente |
| Fase 3 | Catálogo fora deste ciclo |

## Consequências

- Enums `CanalPedido.IFOOD` e `OrigemCliente.IFOOD`; models novos em `MODELOS_COM_TENANT` (exceto `CredencialPlataforma` e `EventoWebhook`, globais).
- Relatório comparativo por canal fica na #126; esta ADR só garante a persistência das taxas.
- Homologação PDV exige Fase 2 estável e conta Profissional com CNPJ.
