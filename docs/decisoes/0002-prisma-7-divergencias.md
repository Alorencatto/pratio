# 0002 — Prisma 7: divergências do bootstrap

- Status: aceita
- Data: 2026-11-30
- Contexto: o schema da seção 9 foi escrito para Prisma 5/6. Prisma 7.10 mudou o gerador, a conexão e a configuração.
- Decisão:
  - **Gerador `prisma-client`** com `output = "../lib/generated/prisma"` (a pasta é gerada pelo `postinstall` e não vai para o Git). O import é `@/lib/generated/prisma/client`.
  - **O `datasource` não tem mais `url`.** A URL fica em `prisma.config.ts` (migrate e seed) e no adapter `@prisma/adapter-pg` passado ao `PrismaClient` (runtime) em `lib/prisma.ts`.
  - **`prisma.config.ts` não usa `env("DATABASE_URL")`**: ele lança erro quando a variável não existe, o que quebrava o `prisma generate` do `postinstall` em clone novo, no CI e em build de imagem. Usamos `process.env.DATABASE_URL ?? ""`; `generate` não conecta, e migrate e seed falham com mensagem clara se a URL estiver vazia.
  - **Seed** configurado em `migrations.seed` (`tsx prisma/seed.ts`), não mais em `package.json`.
  - Migration inicial: `20261130100504_init`.
- Consequências: o client bruto é exportado de `lib/prisma.ts` e restrito por ESLint (ver ADR 0005). Se o Prisma trouxer um modo de gerar sem `url`, o `?? ""` pode virar `env()` de novo.
