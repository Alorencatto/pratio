# ADR 0045 — TokenRouter como fallback de rate limit da IA

- **Data:** 2026-12-03
- **Status:** Aceita
- **Contexto:** O OpenRouter pode responder `429` quando o modelo gratuito está temporariamente limitado. A importação e o OCR precisam manter o fluxo manual disponível sem repetir indefinidamente a chamada principal.

## Decisão

- Quando o provedor principal for OpenRouter e responder `429`, tentar uma única vez o endpoint compatível do TokenRouter em `https://api.tokenrouter.com/v1`.
- A chave fica em `TOKENROUTER_API_KEY`; o modelo padrão é `auto:balance`, configurável por `TOKENROUTER_MODEL` e `TOKENROUTER_VISION_MODEL`.
- O fallback usa o mesmo contrato Chat Completions, guardrails, validação Zod e revisão humana. Outros erros do OpenRouter não acionam o TokenRouter automaticamente.
- Se `TOKENROUTER_API_KEY` estiver ausente, o comportamento permanece a indisponibilidade controlada do provedor principal.

## Consequências

- Um `429` transitório não interrompe imediatamente a importação assistida ou o OCR.
- O TokenRouter passa a ser subprocessador opcional e deve ser incluído na revisão de privacidade/DPA antes de produção.
- A disponibilidade e os modelos efetivos do TokenRouter dependem do catálogo e da configuração da conta; o fallback não elimina a opção manual.
