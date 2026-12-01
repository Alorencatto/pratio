# ADR 0016 — Onda 3 (S9): Backoffice do piloto, eventos de produto e observabilidade

- **Data:** 2026-12-01
- **Status:** Aceito para o piloto (Fase 1a)
- **Referências:** `docs/produto-saas.md` seções 6, 14, 16, 17 e 22; issues #12, #27, #28, #29, #30, #31 e #37.

## Contexto

Para abrir o piloto fechado (Fase 1a) em paralelo à S7 sem depender de migrações de banco nem da cobrança recorrente (S8), precisávamos de:
1. Convite de tenant com `AssinaturaSaas.status = CORTESIA`, registro manual de Pix do piloto e impersonação auditada (#27).
2. Instrumentação dos 7 eventos de produto da seção 17 no servidor (#37).
3. Observabilidade sem PII, logs estruturados com correlação e teste real de backup/restauração (#29).
4. Documentos legais publicados e anonimização de titular mantendo agregados financeiros (#30, parte independente da #17).

## Decisões

1. **Eventos de produto em `AuditLog` (`entidade = "EventoProduto"`):**
   - Evita migration de nova tabela nesta fase (mesmo padrão da ADR 0006 para onboarding).
   - Cada ação usa um `entidadeId` determinístico (ex.: `pedido:<id>:criado`), garantindo idempotência por consulta prévia, isolamento via `prismaDoTenant` e payload sanitizado sem PII.
   - Falhas de gravação são capturadas e logadas em JSON sem bloquear a resposta do usuário.
   - Reavaliação na Fase 2: migrar para tabela dedicada ou pipeline analítico se o volume de `audit_logs` crescer além do confortável.

2. **Cobrança manual Pix do piloto em `AuditLog` (`entidade = "CobrancaPiloto"`):**
   - Mantém trilha imutável e consultável (`valorCentavos`, `dataPagamento`, `referencia`, `userId` do ator) sem gateway nem alteração de schema.

3. **Impersonação via cookie `httpOnly` separado (`pratio_impersonacao`):**
   - JWT HS256 assinado com duração máxima de 30 minutos, vinculado ao `sub` e `sid` da sessão ativa do `superAdmin`.
   - Não altera o refresh token nem cria sessão falsa do cliente; `obterContexto()` resolve o tenant alvo somente quando `sessao.user.superAdmin === true`, expõe `impersonacao` para o banner obrigatório no shell e registra `IMPERSONACAO_INICIAR` / `IMPERSONACAO_ENCERRAR` no `AuditLog` do tenant.

4. **Recorte de `#30` em paralelo à `#17`:**
   - Publicados `/termos`, `/privacidade` e DPA simples (`lib/config/documentos-legais.ts`), links versionados no cadastro e checkout, política de retenção e endpoint `POST /api/v1/clientes/[id]/anonimizar` (`DONO`/`GERENTE`).
   - O opt-in separado de marketing e testes de revogação permanecem dependentes de `#17` (S7.3).
   - Exportação completa de conta (RF-009) permanece na Fase 2 (issue #39).
