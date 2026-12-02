# Pratio

SaaS multi-tenant para produtores independentes de alimentos. Fonte de verdade: [`docs/produto-saas.md`](docs/produto-saas.md). Regras para agentes e convenções: [`AGENTS.md`](AGENTS.md).

Para aprender a operar o Pratio e consultar a disponibilidade de cada módulo, veja o [manual dos módulos](docs/manual-de-modulos.md).

## Começando

```bash
pnpm install
cp .env.example .env          # preencha JWT_SECRET, JWT_REFRESH_SECRET e CRON_SECRET (openssl rand -base64 48)
docker compose up -d          # Postgres 16 e Mailpit (http://localhost:8025)
pnpm db:migrate               # aplica as migrations
pnpm db:seed                  # planos e dados de desenvolvimento (dois tenants)
pnpm dev
```

## Qualidade

```bash
pnpm lint && pnpm typecheck
pnpm test:unit                # cálculos e utilitários
pnpm test:isolamento          # integração com Postgres real + vazamento entre tenants
pnpm build && pnpm test:e2e   # Playwright (desktop e mobile)
```

Decisões de arquitetura: [`docs/decisoes/`](docs/decisoes/). Rastreabilidade `RF-xxx → arquivos → testes`: [`docs/rastreabilidade.md`](docs/rastreabilidade.md).
