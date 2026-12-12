# Session Status

**Updated:** 2026-12-12
**Focus:** #187 + #188 — MCP nativo (M0a + M1 read-only).

## Done
- Implemented RF-1301/RF-1302: `TokenAssistente`, canal `MCP`, `/api/mcp` (mcp-handler), auth Bearer + Origin + rate limit Postgres, auditoria `AssistenteMcp`, tela Conectar IA (MCP), 9 tools read-only reusing assistente consultas.
- ADR 0090, docs RF-1301/1302, `docs/integracoes/mcp.md`, rastreabilidade.
- Unit + isolation tests green; `pnpm typecheck` and `pnpm build` green.

## Next
- Open PR for #187/#188 (no agent merge); manual smoke with a real MCP client (Claude/ChatGPT) calling ≥3 tools.
- Optional later: Resources `pratio://…`, OAuth M0b, write tools M2.
- #178 n8n workflow acceptance and #172 package E2E remain open from prior sessions.

## Notes
- Resources MCP not shipped (tools cover the cases); lista de compras keeps bot behavior (may create list); canal da lista gerada still `ASSISTENTE`.
