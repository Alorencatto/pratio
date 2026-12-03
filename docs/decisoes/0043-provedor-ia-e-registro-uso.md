# ADR 0043 — Provedor de IA, registro de uso e guardrails (Fase 2)

- **Data:** 2026-12-03
- **Status:** Aceita
- **Contexto:** Issue `#106` (consolida `#49`, `#50`, `#51`, `#52`; `RF-108`, `RF-1101`).

## Decisões

1. **Adapter trocável em `lib/integrations/ia/`:**
   - Toda chamada de IA generativa passa por uma interface única (`ProvedorIA`) com contrato de entrada/saída validado em Zod, timeout explícito e fallback seguro (nunca bloqueia o fluxo manual).
   - Configuração exclusiva por variáveis de ambiente (`IA_PROVIDER`, `IA_API_KEY`, `IA_MODEL`, `IA_BASE_URL`, `IA_TIMEOUT_MS`). Sem chave configurada, o adapter retorna indisponibilidade controlada e a UI mantém o fluxo manual.
   - Provedor padrão recomendado: API compatível com OpenAI Responses/Chat Completions com retenção zero / sem treino com dados de clientes (`zero data retention`).
   - O serviço de OCR de rótulo nutricional (`RF-108`/`RF-1101`) mantém o contrato HTTP independente via `OCR_SERVICE_URL` e `OCR_SERVICE_TOKEN` (seção 15 de `docs/produto-saas.md`).

2. **Registro de uso e custo:**
   - Reutilizar `AuditLog` (`acao: "IA_USO"`) com `entidade: "ia"` e `detalhes` estruturados (`funcionalidade`, `provedor`, `modelo`, `tokensEntrada`, `tokensSaida`, `custoCentavos`, `latenciaMs`, `aceita`), sem armazenar conteúdo sensível ou PII.
   - Motivo: evita nova migration antes do fechamento das dependências `#95`/`#96`/`#97` e permite consulta direta por `tenantId` e período para controle de limite mensal.

3. **Guardrails e privacidade:**
   - Contexto montado exclusivamente via `prismaDoTenant(tenantId)`.
   - Redação determinística de PII (CPF, CNPJ, telefone, e-mail) antes do envio ao provedor.
   - Bloqueio de alegações nutricionais/de saúde automáticas (`fit`, `light`, `diet`, `zero`, `low carb`, etc.).
   - Nenhum valor numérico de custo, preço ou macro é calculado pela IA; valores ausentes no OCR permanecem `null` (desconhecido), nunca `0`.
