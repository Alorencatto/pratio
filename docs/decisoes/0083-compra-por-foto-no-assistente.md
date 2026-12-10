# ADR 0083 — Compra por foto/texto no assistente (Fatia 1)

**Status** — aceita  
**Requisito** — RF-806, RF-808 (#178)  
**Data** — 2026-12-07

## Contexto

O painel já importa nota por foto (ADR 0055). O assistente precisa do mesmo fluxo em fatias: Fatia 1 = foto ou itens estruturados → rascunho → prévia `COMPRA_REGISTRAR` → compra `LANCADA`. NFC-e/QR fica fora (Fatia 2 / #133). Estoque e custo efetivos só no recebimento (RF-808).

## Decisões

| Tema | Escolha |
| --- | --- |
| D2 | Itens sem confiança ALTA (e sem escolha explícita) ficam só no rascunho; o chat não cria insumo |
| D3 | Leitura síncrona com timeout ~120 s (mesmo motor de visão do painel) |
| D4 | `atualizaCusto: true` nos itens casados; alerta na prévia se a variação de custo for > 10% |
| OCR | **Assistente (Telegram):** OCR **Somark** + agente NFC-e SEFAZ-SP no **n8n** ([ADR 0087](0087-ocr-somark-e-agente-nfce-sefaz.md)); o Pratio só recebe itens JSON e faz o casamento. **Painel:** mantém visão LLM no servidor (D71 / ADR 0044–0045). Comparação A/B/C e conjunto dourado = follow-up (critério 9 parcial) |

## Contrato

- `POST /api/assistente/v1/compras/leitura` — multipart (`imagem`, painel/legado) ou JSON `{ itens, estabelecimento?, data? }` (caminho preferido do n8n) → `rascunhoId`, casados/pendentes, total, `linkPainel`
- Ação `COMPRA_REGISTRAR` — preparar (prévia 5 min) / confirmar / desfazer (`cancelarCompra` se ainda `LANCADA`)
- Persistência: `ApelidoInsumo`, `RascunhoCompra` (origem `PAINEL` \| `ASSISTENTE`, expira 7 d)
- Painel: `/estoque?vista=nota&rascunho=<id>` reabre o rascunho com sugestões e confiança

## Consequências

- Domínio puro em `lib/domain/correspondencia-de-insumo.ts`; `sugerirInsumoDaNota` vira wrapper
- Confirmação no painel e no chat alimenta apelidos para a próxima leitura
- Avaliação A/B/C do motor OCR e CI com conjunto dourado ficam para entrega futura
- Trocar OCR/NFC-e do chat: ver [ADR 0087](0087-ocr-somark-e-agente-nfce-sefaz.md) (`SOMARK_API_KEY`, nós Somark/agente). O casamento de insumos permanece no Pratio.
