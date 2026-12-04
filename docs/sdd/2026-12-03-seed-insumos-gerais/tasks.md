# Tarefas: seed de insumos gerais

- [x] T1 — extrair helpers para `prisma/seed-demo/apoio.ts` e reutilizar em `prisma/seed-refeicoes.ts`
- [x] T2 — criar `prisma/seed-geral.ts` com tenant Cozinha Demo, 35 insumos, estoque, 2 receitas e 2 produtos
- [x] T3 — adicionar `db:seed:geral` em `package.json`
- [x] T4 — validar `pnpm db:seed` e `pnpm db:seed:geral` duas vezes
- [x] T5 — atualizar `README.md`, `docs/rastreabilidade.md` e ADR 0047
- [x] T6 — ampliar o catálogo com arroz, feijão, frango, acém, tilápia, macarrão e legumes (35 insumos)

## Validação

- [x] `pnpm lint`
- [x] `pnpm typecheck`
- [x] testes unitários relevantes
- [ ] `pnpm test:isolamento` (sem mudança em API/banco de negócio)
- [x] `pnpm build`
- [ ] E2E somente se explicitamente necessário
