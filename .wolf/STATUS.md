# Session Status

**Updated:** 2026-12-06
**Branch:** `feat/rf-203-produto-cliente`
**Focus:** #167 produto personalizado (cliente opcional)

## Done
- Schema `Produto.clienteId` + índices únicos parciais; migração `20261206210000_produto_cliente`
- API/lista/formulário com vínculo e filtro; Cozinha vê coluna, sem filtro (D3 A)
- Guardrails: pedido `PRODUTO_DE_OUTRO_CLIENTE`, cardápio `PRODUTO_PERSONALIZADO`, LGPD desvincula (D5 A)
- ADR 0078 + D99; testes unitários e `tests/integracao/produto-cliente.test.ts` (3/3)

## Next
- Commit / PR da #167
- Conferir UI no `pnpm dev` (lista + formulário + pedido)
