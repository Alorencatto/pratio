# Session Status

**Updated:** 2026-12-19
**Focus:** #212 — correções MCP (pool, cancelamento, paginação, contrato). Branch `fix/212-mcp-pool-paginacao` no worktree `pratio-212`. Sem commit.

## Done nesta sessão
- Pool `max: 1`: `pratio_compra_preparar` e `validarAprovacao` reusam o `tx` da transação.
- Cancelamento de pedido via `pratio_pedido_cancelar` (preparar → confirmar); `pratio_acao_cancelar` só descarta prévia.
- Cursor em pedidos/estoque/clientes/produtos; filtros `de/ate/clienteId/pagamento`; tetos 31/366 dias; alertas sem corte silencioso de 100 produtos.
- Lista de compras MCP somente leitura; auditoria MCP sem duplicar `Assistente`; `ultimoUsoEm` com throttle de 60 s.
- Erros com `code` na resposta e na auditoria; retry estável sem `idempotencyKey`; `"ultima"` ambígua; `valorCentavos`; papel em `consultaClientes`.
- ADR 0097, `docs/integracoes/mcp.md`, rastreabilidade e D109.
- Checks: lint, typecheck, test:unit (1354), build OK. Testes MCP de integração OK.
- `test:isolamento`: 6 falhas pré-existentes na `main` (agenda, detalhe-negocio, ia-isolamento, recalculo-nutricional). Arquivos inalterados.

## Next
- Revisão humana / commit / PR da #212.
- Auth MCP (Bearer/OAuth) permanece fora de escopo.

## Notes
- Trabalho isolado do worktree da fábrica (`feat/fabrica-orca-webhook`).
- Turbopack não resolve `next` quando `node_modules` é symlink para outro repositório.
