# Session Status

**Updated:** 2026-12-07
**Focus:** Issue #178 — Assistente: compra por foto/texto (Fatia 1).

## Done
- Schema: `ApelidoInsumo`, `RascunhoCompra` + migração `20261207180000_rascunho_compra_apelido`; ambos em `MODELOS_COM_TENANT`.
- Domínio `correspondencia-de-insumo` (apelido → fuzzy + confiança); `sugerirInsumoDaNota` vira wrapper.
- Serviços de rascunho/apelidos; painel e `COMPRA_REGISTRAR` alimentam apelidos.
- `POST /api/assistente/v1/compras/leitura` (multipart + JSON); ação `COMPRA_REGISTRAR` com prévia/desfazer.
- Painel: `ImportacaoDeNota` abre por `?rascunho=`; `GET /api/v1/compras/rascunhos/[id]`.
- ADR 0083 (não 0082 — já usado pela agenda), D102, rastreabilidade RF-806/#178.
- Testes: unitários de domínio/tenant OK; integração `compras-assistente` 3/3 OK.

## Next
- Revisão humana e PR da #178. Commit só sob pedido.
- Fatia 2 (NFC-e/QR), conjunto dourado CI e A/B OCR ficam fora.
- Rodar `pnpm prisma generate` no ambiente do usuário se o shim local de `zeptomatch` não existir.
