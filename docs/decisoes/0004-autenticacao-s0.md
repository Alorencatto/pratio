# 0004 — Autenticação da S0: tokens, CSRF, rate limit

- Status: aceita; itens 7 e 8 pendentes de confirmação do dono do produto
- Data: 2026-11-30
- Contexto: RF-001, RF-002 e D9 pedem e-mail e senha, JWT e refresh. O documento não fixa detalhes de cookie, CSRF, rate limit nem recuperação de senha.
- Decisão:
  1. **Tokens com `jose` (HS256).** Acesso de 24 horas (`aud` `pratio:acesso`, claims `sid`, `tid`, `sa`) no cookie `pratio_acesso` (path `/`). Refresh de 30 dias no cookie `pratio_refresh` (path `/api/auth`), **rotacionado a cada uso**; o banco guarda só o SHA-256 em `Sessao.refreshTokenHash`. Reuso de um refresh já rotacionado **revoga a sessão inteira**. Cookies `httpOnly`, `SameSite=Lax`, `Secure` em produção; nada de token em `localStorage`. Atualizado em 2026-12-03 (antes: 15 minutos).
  2. **Renovação silenciosa pelo `proxy.ts`**: sem access válido e com refresh, redireciona para `GET /api/auth/renovar?destino=`, que renova e volta. O destino passa por `destinoSeguro` (só caminhos internos; evita redirecionamento aberto).
  3. **CSRF por verificação de `Origin`** igual a `APP_URL` em toda mutação (`rota(..., { csrf })`), combinado com `SameSite=Lax`. Sem token CSRF separado.
  4. **Rate limit em memória por instância** (`lib/auth/rate-limit.ts`, limites em `LIMITES`). Em produção com várias instâncias o limite efetivo é maior; trocar por Redis/Upstash quando houver mais de uma instância. Nos E2E, `RATE_LIMIT_MULTIPLICADOR=100`.
  5. **Senhas** com `bcryptjs` (custo 12; 4 em teste). Mínimo de 10 caracteres com letra e número. Mesma mensagem para e-mail inexistente e senha errada; `esqueci-senha` responde igual para qualquer e-mail.
  6. **Tokens de e-mail sem tabela**: verificação (24 h) e redefinição (1 h) são JWTs com impressão (fingerprint) do estado do usuário; o de redefinição deixa de valer ao trocar a senha (uso único). Redefinir a senha revoga todas as sessões; trocar a senha logado revoga as outras.
  7. **Cadastro self-service na Fase 1a** (não por convite): cria `User`, `Tenant` em `TRIAL` (14 dias), `Membership` `DONO`, `ConfigFinanceira` e `AuditLog` numa transação. Pendente: confirmar self-service vs convite.
  8. **Login permitido sem e-mail verificado**; a UI mostra um aviso com "Reenviar e-mail". Recursos sensíveis poderão exigir verificação depois. Pendente: confirmar.
  9. **Envio de e-mail com `nodemailer`** (Mailpit em dev/teste).
- Consequências: a impersonação auditada do RF-010 não foi implementada (só a listagem de negócios em `/admin`). Trocar rate limit e política de verificação não exige migração.
