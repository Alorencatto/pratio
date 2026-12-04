# 0056 — Seed de tenant reutilizável e IDs de compra por slug

## Contexto

O seed geral (`prisma/seed-geral.ts`) executava `main()` no topo e concentrava dados e gravação no mesmo arquivo. Para criar a **Da Gabs** reaproveitando o mesmo catálogo em outro tenant, era preciso importar essa base sem executar o seed geral e sem colidir com os IDs fixos de compra já usados pela Cozinha Demo no mesmo banco.

## Decisão

- O catálogo e a gravação foram movidos para `prisma/seed-demo/geral.ts`, exportando `semearCatalogoGeral(config)`. `prisma/seed-geral.ts` ficou como runner fino da Cozinha Demo.
- A identidade do tenant entra por `ConfiguracaoSeedDemo` (e-mail, nome, slug, tipo de operação, fornecedores, marca). O seed da Da Gabs usa `tipoOperacao = MARMITA_FIT` e acrescenta o catálogo fit em `prisma/seed-da-gabs/`.
- IDs de compra continuam fixos para a Cozinha Demo, mas são derivados de `slug + idBase` para os demais tenants. Assim, a mesma compra pode existir em tenants diferentes sem colisão global de chave primária.
- A logo da Da Gabs é um asset público em `public/marcas/da-gabs.webp`, referenciado por `logoUrl`; não depende de S3 no ambiente de demonstração.
- Cada runner mantém a guarda de banco remoto pelo próprio slug (`CONFIRMAR_SEED_NAO_LOCAL=cozinha-demo` ou `da-gabs`) e continua idempotente.

## Consequências

- Rodar mais de um seed de demonstração no mesmo banco deixa de pular compras por colisão de ID.
- O seed geral preserva os IDs históricos e o comportamento observado em produção.
- Novos tenants de demonstração reutilizam o catálogo sem copiar a tabela de dados.
