# ADR 0044 — OpenRouter para IA assistiva

- **Data:** 2026-12-03
- **Status:** Aceita
- **Contexto:** A implementação da issue `#106` precisa usar o mesmo provedor para importação assistida de insumos e OCR de rótulos. O produto quer testar modelos gratuitos sem criar um serviço OCR próprio nesta etapa.

## Decisão

- Usar a API compatível com Chat Completions do OpenRouter nos fluxos de importação (`RF-108`/`#51`) e OCR por visão (`RF-1101`/`#52`).
- O padrão é `IA_PROVIDER=openrouter`, base `https://openrouter.ai/api/v1` e modelo gratuito multimodal `google/gemma-4-26b-a4b-it:free`; cada ambiente pode fixar `IA_MODEL` e `IA_VISION_MODEL`. O cliente envia `IA_FALLBACK_MODELS`/`IA_VISION_FALLBACK_MODELS` ao roteador para failover automático em rate limit ou indisponibilidade; o fallback padrão é `google/gemma-4-31b-it:free`.
- A chave principal é `OPENROUTER_API_KEY`; `IA_API_KEY` continua aceito como alias genérico para preservar o adapter trocável.
- O OCR externo (`OCR_SERVICE_URL`/`OCR_SERVICE_TOKEN`) continua suportado como integração legada, mas fica desativado quando vazio; o caminho padrão é OpenRouter.
- Toda resposta continua validada por Zod, com limite, auditoria por tenant, redação de PII e confirmação humana antes de gravar. No OCR, campo ausente permanece `null`.

## Consequências

- O desenvolvimento local pode começar sem créditos usando os modelos `:free`, sujeito aos limites do próprio OpenRouter.
- O modelo de visão precisa aceitar imagens; o fallback multimodal padrão é `google/gemma-4-31b-it:free`, enquanto um modelo fixado em `IA_VISION_MODEL` deve ser escolhido pelo operador.
- O provedor externo passa a ser subprocessador da aplicação; a política de privacidade e o DPA devem refletir o uso do OpenRouter antes de produção.
- A camada de configuração fica centralizada em `lib/integrations/ia/provedor.ts`, reduzindo divergência entre texto e visão.
- O timeout padrão é de 45 segundos, adequado à variação de latência dos modelos gratuitos; pode ser ajustado por `IA_TIMEOUT_MS`.
