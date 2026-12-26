# 0112 — Uso e comparação de tokens de IA

- **Status:** aceita
- **Data:** 2026-12-22
- **Referência:** pedido do dono

## Contexto

As chamadas de IA gratuita do OpenRouter já recebiam `usage` (`prompt_tokens`, `completion_tokens` e `cost`), mas os clientes de mercado descartavam os tokens e davam retorno apenas de custo e latência. O uso do assistente no painel ficava em `AuditLog` por tenant (`IA_USO`), sem visão global por execução, etapa ou modelo, e a CLI não oferecia histórico para comparar gasto e volume entre execuções.

## Decisão

Os clientes OpenRouter de mercado devolvem `tokensEntrada`, `tokensSaida` e `tokensTotal`, e os estágios aceitam um callback `aoUsar` com etapa, provedor, modelo, tokens, custo e latência. Cada tentativa que o provedor informa `usage` entra no total da etapa, inclusive quando o JSON sai do contrato e o fallback assume. O pipeline de coleta/análise e a extração assistida propagam cada medição; a pesquisa do painel também mede suas chamadas.

`criarMedidorUsoIA` acumula os registros em memória e grava cada chamada na tabela global `usos_tokens_ia` (model `UsoTokensIA`, sem `tenantId`, fora do client do tenant), com `execucaoId`, `origem`, etapa, modelo, tokens, custo, latência e data. Falha ao gravar não interrompe a coleta ou a análise.

`pnpm uso:ia [--desde YYYY-MM-DD] [--ate YYYY-MM-DD] [--origem NOME] [--execucoes N] [--json]` mostra totais, grupos por etapa, modelo e provedor, além das execuções recentes para comparação. `coleta:mercados --ia` imprime o total de cada etapa do pipeline (pré-análise, extração do crawler e pós-processamento), inclusive etapas sem chamada; `analisar:mercados --ia` imprime o resumo da execução (e o relatório de análise inclui a seção); `avaliar:mercados --ia` inclui o uso no JSON; a pesquisa do painel exibe o uso daquela pesquisa.

Os tokens são os reportados pelo provedor (ausência vira zero). Se `usage.total_tokens` for maior que entrada + saída, o total da chamada usa esse valor. O custo segue a conversão conservadora já usada pelo OpenRouter (`usage.cost` em USD a 5,5 BRL/USD), em centavos inteiros. Sem `--ia`, nenhuma chamada de IA é feita e `OPENROUTER_API_KEY`/`CRAWL4AI_PYTHON` continuam dispensáveis.

## Consequências

As medições servem para comparar execuções, etapas e modelos, inclusive as chamadas do painel, sem guardar dados de tenant no registro global de uso. O limite mensal do assistente continua usando o `AuditLog` do tenant. A tela de pesquisa do painel mostra o resumo da própria execução; o histórico consolidado fica na CLI `pnpm uso:ia`. D124 na seção 19.
