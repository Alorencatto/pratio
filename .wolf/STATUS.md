# Session Status

**Updated:** 2026-12-08
**Focus:** Fix n8n — pedidos “dessa semana” colapsavam para um dia.

## Done
- #178+#179+#180 na branch `feat/178-compra-por-foto-assistente` (commit anterior).
- Bug n8n confirmado nas execuções 804–811: `listar_pedidos` com `data=hoje`.
- Workflow `CtL1kA53QYGuA584` atualizado e **publicado** (`6e6ad17c…`): `de`/`ate` + prompt de períodos + fallback dia a dia.
- API Pratio: suporte `de`/`ate` em `GET /api/assistente/v1/pedidos` (código local; commit bloqueado por pnpm/corepack quebrado no PATH).

## Next
- Commit/push do fix da API (quando o `pnpm` local voltar) e merge/deploy para `pratio.vercel.app` usar intervalo nativo.
- Smoke no Telegram: “pedidos dessa semana”.
