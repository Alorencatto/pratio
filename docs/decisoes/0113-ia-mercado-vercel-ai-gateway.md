# 0113 — IA de mercado no Vercel AI Gateway

- **Status:** aceita
- **Data:** 2026-12-25
- **Referência:** pedido do dono

## Contexto

O pipeline opt-in `--ia` da CLI de mercados usava somente OpenRouter `:free` / `openrouter/free`. Na medição ao vivo o pool gratuito respondeu HTTP 429, e a pré-análise caiu no fallback determinístico. O dono tem créditos no Vercel AI Gateway e pediu a opção de rodar o mesmo pipeline com esses créditos, sem tornar o gasto o padrão.

## Decisão

`--ia` continua no OpenRouter gratuito. `--gateway` implica `--ia` e roteia as chamadas de mercado da CLI para `https://ai-gateway.vercel.sh/v1`, autenticado por `AI_GATEWAY_API_KEY` ou `VERCEL_OIDC_TOKEN`. O host fica travado nesse domínio. O modelo padrão é `google/gemini-2.5-flash-lite`, com fallback `google/gemma-4-26b-a4b-it`, ambos configuráveis por `AI_GATEWAY_MODEL` e `AI_GATEWAY_FALLBACK_MODELS`.

A CLI falha cedo, em português, se `--gateway` for pedido sem chave. Cron, tela de pesquisa do painel e `--ia` sem `--gateway` seguem no OpenRouter gratuito. O relatório de tokens grava o provedor `vercel-ai-gateway`. Quando o envelope trouxer custo, a conversão conservadora em centavos permanece; se o Gateway não informar custo, o total de tokens continua e o gasto fica nos logs do Gateway.

## Consequências

A coleta `--gateway` gasta créditos do Vercel AI Gateway e não usa o pool `:free`. A chave entra só no `.env` local (`dotenv` da CLI). A pesquisa do painel não herda essa opção. D125 na seção 19.
