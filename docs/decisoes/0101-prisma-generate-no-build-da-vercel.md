# ADR 0101 — Gerar o client Prisma também no `prebuild`

**Status** — aceita  
**Data** — 2026-12-19

## Contexto

O client em `lib/generated/` não vai para o Git (ADR 0002). O `postinstall` e o `vercel-build` já chamam `prisma generate`. Depois do merge do #216 e do #217, produção e previews da Vercel falharam em cerca de 25 segundos; o último deploy bom foi o #215. Localmente, `next build` sem regenerar o client quebra no typecheck (`janelaRendimentoLotes`, `RendimentoRegistrado`, `ReceitaVersao`). Com `prisma generate`, o mesmo `vercel-build` conclui.

## Decisão

O script `prebuild` passa a rodar `prisma generate` antes de `next build`. Assim o client acompanha o schema mesmo quando o install vem do cache e o `postinstall` não roda. O `vercel-build` continua gerando o client e aplicando `migrate deploy`.

## Consequências

- `pnpm build` e o typecheck do `next build` deixam de depender só do `postinstall`.
- Sem mudança de schema. A migration `20261219120000_rendimento_real_receita` permanece a mesma.
