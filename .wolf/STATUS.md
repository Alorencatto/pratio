# Session Status

**Updated:** 2026-12-19
**Focus:** Deploys da Vercel falhando após o #216. Branch `fix/vercel-prisma-generate`, PR #218.

## Done nesta sessão
- Produção segue no deploy do #215.
- Preview sem `migrate deploy` passou; com migrate o deploy falha em ~24 s.
- `vercel-build` agora repete `prisma migrate deploy` até 5 vezes.

## Next
- Conferir o preview do PR #218 com migrate restaurado.
- Se ainda falhar com P3009, resolver a migration no Neon.
- Merge humano para republicar produção.

## Notes
- Logs da Vercel exigem login.
