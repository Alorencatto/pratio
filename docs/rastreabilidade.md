# Rastreabilidade `RF-xxx → arquivos → testes`

Atualizada a cada PR (seção 22.1 e 22.6 de `docs/produto-saas.md`).

| RF | Descrição | Fatia | Arquivos | Testes |
| --- | --- | --- | --- | --- |
| RF-001 | Cadastro self-service com verificação de e-mail | S0 | `lib/schemas/auth.ts`, `lib/domain/slug.ts`, `lib/services/plataforma/cadastro.ts`, `app/api/auth/{cadastro,verificar-email,reenviar-verificacao}/route.ts`, `components/auth/{formulario-cadastro,confirmacao-de-email}.tsx`, `app/(autenticacao)/{cadastro,verificar-email}/page.tsx` | `lib/domain/slug.test.ts`, `lib/schemas/auth.test.ts`, `tests/integracao/auth.test.ts`, `tests/e2e/autenticacao.spec.ts` (RF-001) |
| RF-002 | Login, logout, recuperação e troca de senha | S0 | `lib/auth/*`, `lib/services/plataforma/autenticacao.ts`, `proxy.ts`, `app/api/auth/*/route.ts`, `components/auth/formulario-{login,esqueci-senha,redefinir-senha}.tsx`, `app/(autenticacao)/*` | `lib/auth/*.test.ts`, `tests/integracao/auth.test.ts`, `tests/e2e/autenticacao.spec.ts` (RF-002) |
| RF-010 (mínimo) | Backoffice: lista de negócios (sem impersonação) | S0 | `lib/services/plataforma/negocios.ts`, `lib/tenant/guards.ts`, `app/(plataforma)/admin/*`, `components/plataforma/tabela-de-negocios.tsx`, `components/shell/shell-da-plataforma.tsx` | `tests/e2e/autenticacao.spec.ts` (RF-010) |
| Isolamento de tenant (seção 8.1) | `prismaDoTenant`, guardião de schema, client bruto restrito | S0 | `lib/tenant/*`, `lib/prisma.ts`, `eslint.config.mjs` | `lib/tenant/regras-de-tenant.test.ts`, `tests/integracao/isolamento-de-tenant.test.ts` |
| Shell e tema (seção 21) | `AppShell` vazio com navegação, tema sem flash | S0 | `components/shell/*`, `app/layout.tsx`, `app/globals.css`, `astryx-themes.ts`, `providers.tsx` | `tests/e2e/autenticacao.spec.ts` (RF-001, navegação desktop e mobile); spike em `docs/decisoes/astryx-spike.md` |
