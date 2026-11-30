# 0005 — Isolamento de tenant: client bruto, extension e teste de vazamento

- Status: aceita
- Data: 2026-11-30
- Contexto: a seção 8.1 exige isolamento por `tenantId` impossível de esquecer, com teste de vazamento no CI.
- Decisão:
  - **Todo acesso a dados de negócio passa por `prismaDoTenant(tenantId)`** (`lib/tenant/prisma-tenant.ts`), uma Prisma extension que aplica `aplicarTenant` (função pura em `lib/tenant/regras-de-tenant.ts`) a leituras, escritas, `upsert`, `createMany` etc.
  - **`MODELOS_COM_TENANT`** lista os 41 models com `tenantId`. Um **guardião de schema** (teste unitário) falha se surgir um model com `tenantId` que não esteja na lista, e vice-versa.
  - **Divergência explícita em vez de sobrescrever:** se o chamador informar `tenantId` (ou `id` de tenant) diferente do contexto, `aplicarTenant` **lança "divergente"**. A primeira versão sobrescrevia em silêncio, o que escondia bugs; os testes de isolamento revelaram isso.
  - **Client bruto restrito por ESLint** (`no-restricted-imports`) a `lib/tenant`, `lib/auth`, `lib/services/plataforma`, `prisma` e `tests`.
  - **Guards** em `lib/tenant/guards.ts` para rotas de API e páginas (`exigirContextoDoTenant*`, `exigirSuperAdmin*`); sem tenant na sessão, a página redireciona e a API devolve `{ error, code, details }`.
  - **Contador sequencial** (`lib/services/contador-sequencial.ts`) por `INSERT … ON CONFLICT` atômico, sempre filtrado pelo tenant.
  - **Teste de vazamento** em `tests/integracao/isolamento-de-tenant.test.ts` (`pnpm test:isolamento`), contra o Postgres `pratio_test`, no CI.
- Consequências: toda fatia nova com model novo precisa entrar em `MODELOS_COM_TENANT`. Não há Row Level Security no Postgres; é uma defesa adicional possível em fase posterior.
