# Pratio

SaaS multi-tenant para produtores independentes de alimentos. Fonte de verdade: [`docs/produto-saas.md`](docs/produto-saas.md). Regras para agentes e convenções: [`AGENTS.md`](AGENTS.md).

Para a visão de produto, com funcionalidades e status para análise e apresentação, veja [módulos e funcionalidades](docs/modulos-e-funcionalidades.md). Para a referência técnica de módulos, regras e APIs, veja a [documentação do sistema](docs/documentacao-do-sistema.md). Para o passo a passo de operação, veja o [manual dos módulos](docs/manual-de-modulos.md).

## Começando

```bash
pnpm install
cp .env.example .env          # preencha JWT_SECRET, JWT_REFRESH_SECRET e CRON_SECRET (openssl rand -base64 48)
docker compose up -d          # Postgres 16 e Mailpit (http://localhost:8025)
pnpm db:migrate               # aplica as migrations
pnpm db:seed                  # planos, dois tenants e catálogo de refeições
pnpm db:seed:geral            # tenant Cozinha Demo com insumos, receitas, produtos, compras, clientes e pedidos
pnpm db:seed:da-gabs          # tenant Da Gabs (fit): catálogo geral + insumos, receitas, produtos, clientes e pedidos fit
pnpm coleta:mercados          # preços públicos de Super Pague Menos, São Vicente e Tenda em Salto/SP
pnpm coleta:mercados farinha  # só esse alimento; --lista arquivo.txt lê um item por linha
pnpm coleta:mercados farinha --ia  # fallback IA gratuito; imprime tokens e custo por etapa do pipeline
pnpm coleta:mercados farinha --gateway  # mesmo pipeline no Vercel AI Gateway (AI_GATEWAY_API_KEY no .env)
pnpm analisar:mercados arroz --ia  # relatório de ofertas coletadas com análise IA opcional
pnpm analisar:mercados arroz --gateway  # mesma análise no Vercel AI Gateway
pnpm analisar:mercados --lista alimentos.txt --gateway  # analisa cada item da lista e imprime tokens e custo
pnpm uso:ia                   # tokens e custo por execução, etapa e modelo (--desde, --ate, --origem, --json)
# Guia completo: docs/busca-e-analise-de-mercados.md
pnpm dev
```

## CI/CD

- **CI:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) roda em todo PR e em todo push na `main` (lint, typecheck, testes unitários, isolamento de tenant e build). E2E fica sob demanda para fluxos críticos.
- **CD:** o projeto Vercel está ligado a `Alorencatto/pratio`. Merge (ou push) na `main` dispara o deploy de produção em https://pratio.vercel.app. Outras branches e PRs geram preview.

Fluxo esperado: abrir PR → CI verde → merge na `main` → Vercel publica produção (`vercel-build` aplica migrations e sobe o Next.js).

## Deploy na Vercel (free tier)

O piloto usa Vercel Hobby e Neon Free, região São Paulo ([ADR 0035](docs/decisoes/0035-deploy-vercel-hobby-neon.md)). O plano Hobby é só para uso não comercial; cobrar clientes exige o plano Pro.

1. No [Neon](https://neon.tech), crie um projeto na região **São Paulo (gru1)** — ou instale a integração Neon no projeto da Vercel, plano `free_v3`, com `--meta region=gru1` e `--meta auth=false`.
2. Na Vercel, ligue o repositório pessoal `Alorencatto/pratio` (o Hobby não conecta repositório de organização) com branch de produção `main`. A integração grava `DATABASE_URL` (pooler) e `DATABASE_URL_UNPOOLED`. Defina também, para Production:

| Variável | Valor |
| --- | --- |
| `JWT_SECRET` | `openssl rand -base64 48` |
| `JWT_REFRESH_SECRET` | outro valor, também com 48 bytes |
| `CRON_SECRET` | outro valor, também com 48 bytes |
| `APP_URL` | `https://` + domínio de produção, sem barra no final |

Se o banco não vier da integração, use `DIRECT_URL` com a string direta (sem `-pooler`) no lugar de `DATABASE_URL_UNPOOLED`.

Não defina `NODE_ENV` no painel. E-mail de verdade pede `RESEND_API_KEY` e um domínio verificado. Logo pede as variáveis `S3_*`.

O deploy roda as migrations. O cron diário chama `/api/cron/trial-e-inadimplencia`.

### Semear o tenant de demonstração em banco remoto

`pnpm db:seed:geral` cria o tenant **Cozinha Demo** e é idempotente. Ele recusa `DATABASE_URL` fora de `localhost`; para um banco de demonstração remoto, use a URL direta e confirme o slug:

```bash
DATABASE_URL="$DATABASE_URL_UNPOOLED" CONFIRMAR_SEED_NAO_LOCAL=cozinha-demo pnpm db:seed:geral
```

Aplique as migrations antes (`pnpm db:deploy` com a mesma URL). **Não rode esse seed em banco com dados reais:** ele cria clientes e pedidos fictícios e um login de demonstração com a senha de desenvolvimento. Para definir outra senha na criação do login, use `SEED_DEMO_SENHA` na primeira execução.

`pnpm db:seed:da-gabs` cria o tenant **Da Gabs** (marmitas fit) com a mesma base de insumos, receitas, produtos, compras, clientes e pedidos, mais um catálogo fit complementar (aveia, quinoa, grão-de-bico, salmão, tofu, bowls e sucos), marca própria e logo em `public/marcas/da-gabs.webp`. Ele também é idempotente e usa a guarda do próprio slug:

```bash
DATABASE_URL="$DATABASE_URL_UNPOOLED" CONFIRMAR_SEED_NAO_LOCAL=da-gabs pnpm db:seed:da-gabs
```

Login de demonstração: `dagabs@pratio.local` (senha de desenvolvimento ou `SEED_DEMO_SENHA`).

## Qualidade

```bash
pnpm lint && pnpm typecheck
pnpm test:unit                # cálculos e utilitários
pnpm test:isolamento          # integração com Postgres real + vazamento entre tenants
pnpm build                    # verificação de produção
# opcional: pnpm test:e2e     # Playwright, somente sob demanda
```

## Processo de desenvolvimento

A issue ou o pedido define o escopo; implemente diretamente na branch atual e valide com os testes unitários dos arquivos afetados. Não há exigência de ficha SDD — os documentos em [`docs/sdd/`](docs/sdd/) são referência histórica.

Decisões de arquitetura: [`docs/decisoes/`](docs/decisoes/). Rastreabilidade `RF-xxx → arquivos → testes`: [`docs/rastreabilidade.md`](docs/rastreabilidade.md).
