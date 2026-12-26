# 0114 — Análise de preços da lista de alimentos na CLI

- **Status:** aceita
- **Data:** 2026-12-25
- **Referência:** pedido do dono

## Contexto

`pnpm analisar:mercados` já gerava um relatório por produto, com `--ia` ou `--gateway` opcionais (ADR 0111 e 0113). A coleta aceita `--lista alimentos.txt`, mas a análise pedia um termo por vez. O dono pediu a mesma leitura da lista como comando, com rastreio de tokens e custo.

## Decisão

`pnpm analisar:mercados --lista alimentos.txt [--ia|--gateway] [--saida relatorio.md]` lê um alimento por linha, no mesmo formato da coleta, e analisa cada item no catálogo já coletado. Cada alimento passa pela pré-análise e pelo filtro da busca sozinho, para a IA não misturar itens. O relatório da lista traz um resumo da melhor oferta comparável por tipo e unidade, o detalhe de cada alimento e, quando houver IA, o total de chamadas, tokens e custo da execução. A análise não dispara coleta e não altera custos.

`--ia` continua no OpenRouter gratuito. `--gateway` gasta créditos do Vercel AI Gateway. Sem IA, a consulta do catálogo permanece gratuita.

## Consequências

Quem já coletou a lista pode repetir a análise sem nova coleta. A correspondência continua sendo sugestão e pede revisão de equivalência. D126 na seção 19.
