# 0035 — Deploy do piloto na Vercel Hobby com Neon Free

- Status: aceita para o piloto; uso comercial exige Vercel Pro
- Data: 2026-12-02
- Contexto: D5 recomenda Vercel + Postgres gerenciado. O dono do produto pediu o free tier. O Hobby da Vercel só permite uso pessoal e não comercial, cron no máximo uma vez por dia e não liga repositório de organização do GitHub. O Neon Free entrega 1 GB, 100 CU-horas por mês, scale-to-zero após 5 minutos e histórico de restauração de 6 horas — abaixo do backup de 14 dias da seção 7.7.
- Decisão:
  - App na **Vercel Hobby**, funções em **gru1** (São Paulo). Banco no **Neon Free**, região **gru1**.
  - `DATABASE_URL` é a connection string com pooler. A migração usa `DATABASE_URL_UNPOOLED` ou `DIRECT_URL` (`prisma.config.ts`).
  - O script `vercel-build` roda `prisma generate`, `prisma migrate deploy` e `next build`. O `generate` é explícito porque o client em `lib/generated/` não vai no Git e o build na Vercel falhou sem ele. O `prebuild` também gera o client, para o `next build` não usar um client velho quando o install vier do cache ([ADR 0101](0101-prisma-generate-no-build-da-vercel.md)). A integração Neon cria um branch próprio para cada preview, então a migration do preview não altera o banco de produção.
  - O client em produção abre no máximo 1 conexão por instância (`lib/prisma.ts`).
  - Cron diário `0 8 * * *` (por volta das 5h em Brasília, com a precisão de hora do Hobby) em `/api/cron/trial-e-inadimplencia`. A Vercel envia `Authorization: Bearer $CRON_SECRET`.
  - Node `22.x` no deploy. E-mail de produção continua no Resend; logo continua em S3 compatível. Sem essas variáveis o app sobe, mas não envia e-mail nem grava logo.
  - A integração injeta `DATABASE_URL` (pooler) e `DATABASE_URL_UNPOOLED` (migração). `DIRECT_URL` continua aceito se o banco for criado fora da integração. Neon Auth fica desligado: o Pratio já autentica com JWT.
  - **CD:** o GitHub `Alorencatto/pratio` fica ligado ao projeto Vercel com branch de produção `main`. Todo merge/push na `main` gera deploy de produção; PRs geram preview. O CI continua no GitHub Actions (qualidade antes do merge).
- Consequências: cobrar clientes ou publicar como produto comercial viola o Hobby e pede Vercel Pro. Se o custo do Pro não couber, a opção B (VPS) da D5 continua válida. Para reverter o CD, desconecte o repositório na Vercel; para reverter o restante, apague `vercel.json`, o script `vercel-build` e volte o datasource a usar só `DATABASE_URL`.
