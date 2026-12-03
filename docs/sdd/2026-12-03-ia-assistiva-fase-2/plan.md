# Plano: IA assistiva Fase 2 — fundação, importação de insumos e OCR de rótulo

**Spec:** `docs/sdd/2026-12-03-ia-assistiva-fase-2/spec.md`

## Abordagem

A entrega será dividida em três camadas incrementais sobre a mesma base de segurança e isolamento por tenant:

1. **IA.0 (Fundação):** criar `lib/integrations/ia/` seguindo o padrão de adapters do projeto (`email`, `asaas`), com interface de provedor trocável, timeouts, validação estrita de entrada/saída com Zod, sanitização/redação de PII antes do envio e guardrails determinísticos. O controle de uso, custo e limite mensal por tenant/plano será centralizado em um serviço dedicado (`lib/services/ia/`), registrando métricas sem armazenar conteúdo sensível.
2. **IA.1 (Importação assistida):** reutilizar a normalização e busca determinística de duplicatas já existentes no domínio de insumos (`RF-101`/`RF-107`) e expor um endpoint de extração que retorna propostas estruturadas (com score de confiança). A UI apresentará uma tabela/lista de revisão editável em Astryx antes de invocar os serviços de gravação.
3. **IA.2 (OCR de rótulo):** reutilizar a infraestrutura de upload/normalização de imagens (ADR 0013) e conectar ao OpenRouter por visão, com `OCR_SERVICE_URL` e `OCR_SERVICE_TOKEN` preservados para compatibilidade legada. O retorno alimentará o formulário de insumo (`#96`) como rascunho editável, preservando `null`/desconhecido para campos ausentes.
4. **Resiliência do provedor:** quando o OpenRouter responder `429`, tentar uma única vez o endpoint OpenAI-compatible do TokenRouter (`TOKENROUTER_API_KEY`, modelo `auto:balance`) e manter a revisão humana/fluxo manual como fallback final.

## Arquivos e contratos

| Área | Arquivos prováveis | Mudança |
| --- | --- | --- |
| Documentação / ADR | `docs/decisoes/NNNN-provedor-ia-e-registro-uso.md` | Escolha do provedor, retenção, região e modelo de registro de uso |
| Integração IA | `lib/integrations/ia/provedor.ts`, `lib/integrations/ia/ocr.ts`, `lib/integrations/ia/contratos.ts` | Adapter trocável de IA, cliente HTTP do OCR e schemas Zod |
| Domínio | `lib/domain/ia-guardrails.ts`, `lib/domain/insumos-duplicidade.ts` | Redação de PII, checagem numérica/alegações e match determinístico |
| API / Serviços | `lib/services/ia/uso-e-limites.ts`, `lib/services/ia/importacao-insumos.ts`, `lib/services/ia/ocr-rotulo.ts` | Orquestração, controle de orçamento mensal por plano e logs |
| Rotas | `app/api/v1/ia/importar-insumos/route.ts`, `app/api/v1/ia/ocr-rotulo/route.ts` | Endpoints autenticados com `tenantId` da sessão e rate limit |
| UI (Astryx) | `components/estoque/importacao-assistida-ia.tsx`, `components/estoque/ocr-rotulo-insumo.tsx` | Tela de revisão editável de importação e gatilho/revisão de OCR no insumo |
| Testes e Avaliação | `tests/ia/avaliacao-dourada.test.ts`, `tests/integracao/ia-isolamento.test.ts` | Casos dourados, prompt injection, falhas de provedor e isolamento |

## Ordem e riscos

1. **ADR e dependências:** confirmar estado de `#96` (campos de macros no insumo) e `#97` (limites por plano); registrar ADR do provedor e do registro de uso.
2. **IA.0 (Fundação):** contratos Zod, adapter, guardrails, serviço de uso/limites e suíte de avaliação + prompt injection.
3. **IA.1 (Importação assistida):** serviço de extração + deduplicação determinística, rota `/api/v1/ia/importar-insumos` e UI de revisão editável.
4. **IA.2 (OCR de rótulo):** cliente OCR, rota `/api/v1/ia/ocr-rotulo` com upload seguro de imagem e integração ao formulário de insumo.
5. **Documentação e validação:** atualizar `docs/rastreabilidade.md` e rodar suíte completa.

**Riscos:**
- Dependências `#95`, `#96` e `#97` ainda abertas podem exigir mocks/interfaces temporárias ou aguardar merge antes da integração final.
- Vazamento de PII ou prompt injection em textos livres (observações/listas coladas): mitigado por redação prévia, prompt estruturado e validação estrita em Zod.
- Custos inesperados de provedor: mitigado por limite mensal rígido por tenant e fallback manual sempre disponível.
