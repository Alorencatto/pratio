# Session Status

**Updated:** 2026-12-07
**Focus:** Issue #180 — créditos mensais do assistente por plano (branch `feat/178-compra-por-foto-assistente`).

## Done
- #178 Fatia 1 (compra por foto/texto) + n8n Assistente publicado.
- #179: listagem/desfazer no painel (D1–D3 = A); ADR 0084 + D103.
- #180 (D1–D5):
  - Schema: `limiteCreditosAssistenteMes`, `ConsumoCreditoAssistente`, `CreditoExtraAssistente` + migração `20261207200000_creditos_assistente`
  - Domínio/serviço: `lib/domain/creditos-assistente.ts`, `lib/services/assistente/cota.ts` (consulta/consumo atômico + extras)
  - Teto IA unificado R$50 (painel + bot) em `uso-e-limites.ts`
  - APIs: `POST/GET /api/assistente/v1/cota`, `GET /api/v1/assistente/cotas`, `POST …/creditos-assistente`
  - UI: assinatura, secao-uso-assistente, painel-do-piloto (extras)
  - Docs: ADR 0085, D104, seção 13, rastreabilidade
  - Testes OK: unit `creditos-assistente` + `planos` (8); integração `creditos-assistente` (5)

## Next
- Revisão humana / PR da branch (agora #178+#179+#180).
- Commit só sob pedido.
- Fora: pacotes pagos de crédito, templates WhatsApp, histórico de mensagens no painel.
