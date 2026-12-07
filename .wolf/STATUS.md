# Session Status

**Updated:** 2026-12-07
**Branch:** main
**Focus:** RF-506 · Etiquetas de expedição (#171)

## Done
- #171: etiquetas por pedido em térmica e A4, lote diário, continuações, pagamento configurável e escopo do entregador. ADR 0080.
- #157: `MARGEM_INCOMPATIVEL` 422, teto dinâmico na UI, cascata resiliente, assistente alinhado ao painel
- #159 R1+R5: assinatura de alergênicos só por conjunto de itens; receita altera invalida produtos; ADR 0076
- #164: decisão A documentada (ADR 0077 + D98); sem markup

## Next
- #171: aplicar a migration no deploy. Integração e E2E seguem a validação do CI.
- Opcional: commit das correções na main
- #159 PR3 (R2–R4/R6) após #161

## RF-211 · #160 e #163
- Datas de fabricação e validade no PDF individual, validade e código para lotes de produção. O cardápio mantém prazo em dias.
- Marca como padrão no individual e no cardápio, prévia e aviso de falha do logo. ADR 0079.
- Pendências externas: verificar S3 em produção e confirmar impressora e papel para a versão monocromática com logo.

## Graphify
- CLI `graphifyy` 0.9.127 via `uv` em `~/.local/bin` (extra `sql` para migrations).
- Integração OpenCode: `.opencode/skills/graphify/`, `.opencode/plugins/graphify.js` e seção `## graphify` no `AGENTS.md`.
- Grafo só-código em `graphify-out/` (4.876 nós, 16.611 arestas, 183 comunidades); pasta ignorada no Git.
- Manter atualizado: `graphify update .`; consultar: `graphify query "..."`.
