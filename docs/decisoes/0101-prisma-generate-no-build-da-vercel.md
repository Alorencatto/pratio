# ADR 0101 — Build da Vercel: client Prisma e retry da migration

**Status** — aceita  
**Data** — 2026-12-19

## Contexto

Depois dos merges #216 e #217, produção e previews da Vercel falharam em cerca de 24 segundos. O último deploy bom foi o #215. O `next build` local conclui. Um preview de diagnóstico **sem** `prisma migrate deploy` na Vercel concluiu com sucesso; o mesmo código **com** migrate voltou a falhar. A etapa que quebra o deploy é a migration no banco Neon, não o typecheck do Next.

O client em `lib/generated/` continua fora do Git. O `prebuild` gera o client antes do `next build`, para o install em cache não deixar um client velho.

## Decisão

- `prebuild` roda `prisma generate`.
- `vercel-build` chama `scripts/vercel-build.mjs`: generate, `prisma migrate deploy` com até 5 tentativas e intervalo de 4 s, depois `next build`.
- A migration `20261219120000_rendimento_real_receita` não muda de checksum.

## Consequências

- Falha transitória de conexão no Neon (branch de preview ou pooler) ganha nova tentativa no mesmo deploy.
- Se a migration tiver ficado marcada como falha (`P3009`), o retry sozinho não resolve: é preciso `prisma migrate resolve` no banco.
- Sem mudança de schema além do que o #216 já trouxe.
