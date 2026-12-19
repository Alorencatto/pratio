# ADR 0101 — Build da Vercel: recuperar migration falha (P3009)

**Status** — aceita  
**Data** — 2026-12-19

## Contexto

Depois do merge do #216, `prisma migrate deploy` na Vercel falhou e deixou `20261219120000_rendimento_real_receita` marcada como falha. Os deploys seguintes passaram a sair com `P3009` e não aplicam migration nenhuma. O `next build` local conclui. Um preview sem migrate na Vercel também concluiu.

## Decisão

- `prebuild` gera o client Prisma.
- `vercel-build` chama `scripts/vercel-build.mjs`.
- Se o deploy encontrar `P3009` nessa migration, o script lê `_prisma_migrations.logs`, confere se colunas e tabelas existem e:
  - schema intacto: `migrate resolve --rolled-back` e aplica de novo;
  - schema completo: `migrate resolve --applied`;
  - schema parcial: completa os objetos que faltam e marca `--applied`.
- A migration original não muda de checksum.

## Consequências

- O próximo deploy na Vercel destrava o banco de preview e, depois do merge, o de produção.
- O log original da falha passa a aparecer no build, sem URL de conexão.
- Sem mudança nova de schema além do #216.
