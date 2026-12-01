# Auditoria de Segurança e Isolamento das Rotas (NFR seção 6 / #28)

Data da auditoria: 2026-12-01.

## 1. Rotas auditadas
- **`app/api/v1/**` (exceto `admin`):** 100% utilizam `exigirContextoDoTenantNaApi(...)`, resolvendo `tenantId` e `papel` exclusivamente a partir do JWT + registro de `Sessao` + `Membership` no banco (`lib/auth/contexto.ts`), e consultando dados de negócio via `prismaDoTenant(tenantId)` (imposto por ESLint).
- **`app/api/v1/admin/**`:** 100% utilizam `exigirSuperAdminNaApi()`, retornando `401` sem sessão e `403` para qualquer usuário não `superAdmin`.
- **`app/api/public/[slug]/pedidos`:** resolve `tenantId` exclusivamente pelo `slug` + `cardapioId` publicado (`buscarCardapioPublico`), ignora/rejeita qualquer `tenantId` no body (Zod), exige `Idempotency-Key` (16–128 chars), aplica rate limit (`LIMITES.checkoutPublico`) e retorna apenas `{ pedido: { numero, totalCentavos, publicToken }, chavePix, repetido }` — sem custo, margem ou PII extra.
- **Upload de logo (`app/api/v1/negocio/logo` + `lib/storage/logos.ts`):** protegido por CSRF, papel `DONO`, rate limit por tenant+IP, limite de 2 MB, validação de MIME + decodificação real com `sharp` (`limitInputPixels: 16_000_000`), conversão obrigatória para WebP, validação estrita de chave por regex UUID contra path traversal, e bloqueio de disco local em `NODE_ENV=production`.
- **Segredos e sessões:** senhas com `bcryptjs`, refresh tokens e tokens de convite armazenados somente como SHA-256 (`hashToken`), cookies `httpOnly` + `sameSite=lax` + `secure` em produção, sem credenciais em código (`env()`).
- **Erros e cabeçalhos:** `rota()` anexa `x-request-id`, captura erros inesperados sem expor stack trace ao cliente (`500 ERRO_INTERNO`) e envia ao Sentry sanitizado. `next.config.ts` adiciona `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` e `Permissions-Policy`.
- **Crons e webhooks futuros:** utilitário `lib/auth/segredo-interno.ts` com comparação em tempo constante (`timingSafeEqual`) e verificação HMAC-SHA256.

## 2. Riscos residuais documentados (fora do escopo do piloto)
- **Rate limit em memória (`lib/auth/rate-limit.ts`):** suficiente para instância única do MVP/piloto; migrar para store distribuído (Redis/Upstash ou Postgres) quando houver múltiplas réplicas.
- **RLS no PostgreSQL:** planejado como defesa em profundidade na Fase 2 (issue #47, seção 8.2).
- **Auditoria de dependências em produção:** manter `pnpm audit` no pipeline de CI antes do lançamento público.
