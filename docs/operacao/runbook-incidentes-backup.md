# Runbook de Incidentes, Observabilidade, Backup e Restauração (#29)

## 1. Health Check (`GET /api/health`)
- **Semântica:**
  - `200 OK` (`status: "ok"`, `banco: "ok"`): aplicação pronta e banco PostgreSQL respondendo a `SELECT 1`.
  - `503 Service Unavailable` (`status: "degradado"`, `banco: "erro"`): falha na conectividade com o PostgreSQL.
- **Cabeçalhos:** `Cache-Control: no-store` (nunca cacheado).
- **Campos:** `status`, `banco`, `versao`, `uptimeSegundos`, `verificadoEm`.

## 2. Observabilidade (Sentry + Logs Estruturados)
- **Correlação:** toda resposta de `app/api/**` via `rota()` retorna o cabeçalho `x-request-id`.
- **Logs:** `lib/observabilidade/logger.ts` emite JSON estruturado em uma linha (`ts`, `nivel`, `operacao`, `requestId`, `tenantHash`, `duracaoMs`) com sanitização automática de PII e segredos.
- **Sentry:** configurado em `sentry.server.config.ts`, `sentry.edge.config.ts`, `instrumentation-client.ts` e `lib/observabilidade/sentry-opcoes.ts` com `dataCollection` desabilitado e `beforeSend` removendo cookies, headers, body e campos sensíveis.
- **Alertas recomendados em produção:**
  - Taxa de 5xx > 1% em 5 min (checkout público `/api/public/*/pedidos` e autenticação).
  - `GET /api/health` retornando 503 por 2 checagens consecutivas.
  - Falha de execução de cron ou webhook (quando ativos na Fase 1b/2).

## 3. Backup Diário Cifrado e Política de Retenção
- **Script:** `scripts/backup-postgres.mjs` (usa `pg_dump --no-owner --no-acl` + cifragem autenticada **AES-256-GCM** via `BACKUP_KEY`).
- **Rotina recomendada:** execução diária às 03:00 UTC com upload para bucket S3 privado (acesso mínimo de escrita) e retenção de 30 dias diários + 6 meses mensais.
- **Comandos:**
  ```bash
  BACKUP_KEY="<segredo-32+chars>" DATABASE_URL="<url>" node scripts/backup-postgres.mjs backup backup-YYYY-MM-DD.sql.enc
  BACKUP_KEY="<segredo-32+chars>" DATABASE_URL="<url-destino>" node scripts/backup-postgres.mjs restore backup-YYYY-MM-DD.sql.enc
  ```

## 4. Evidência do Teste Real de Restauração
- **Data:** 2026-12-01
- **Ambiente:** PostgreSQL 16 (container `pratio-postgres-1`), banco origem `pratio_test` → banco temporário `pratio_restore_test`.
- **Backup cifrado:** 99.176 bytes originais → 99.204 bytes cifrados (AES-256-GCM) em **2,41 s**.
- **Restauração (`ON_ERROR_STOP=1`):** 99.176 bytes restaurados em **5,01 s**.
- **Validação:** 48 tabelas restauradas no schema `public` sem erros; banco e arquivo temporários removidos ao final.

## 5. Resposta a Incidentes, Rollback e Recuperação de Webhook/Cron
1. **Triagem:** coletar `x-request-id` e `tenantHash` no Sentry/logs; checar `GET /api/health`.
2. **Rollback de deploy:** reverter para a release anterior (tag/imagem) preservando migrations retrocompatíveis (nunca rodar `DROP` destrutivo sem janela de transição).
3. **Recuperação de webhook/cron (Fase 1b/2):**
   - Webhooks são idempotentes por `(provedor, eventoId)` em `eventos_webhook`; reenviar eventos falhos após corrigir a causa raiz.
   - Crons protegidos por `CRON_SECRET` (`lib/auth/segredo-interno.ts`) podem ser reexecutados manualmente com `Authorization: Bearer $CRON_SECRET`.
