# 0111 — Relatório de preços coletados na CLI

- **Status:** aceita
- **Data:** 2026-12-21
- **Referência:** solicitação direta do dono

## Contexto

A coleta já registra ofertas públicas de seis mercados, mas não oferece um relatório independente para procurar o menor preço. O número 0109 já estava ocupado na `main` pela Sonda pelo CEP de configuração (D121).

## Decisão

`pnpm analisar:mercados "produto" [--ia] [--saida relatorio.md]` consulta o catálogo global existente, sem executar coleta ou alterar dados. A lista de vários alimentos entra por `--lista` (ADR 0114). O relatório apresenta todas as ofertas correspondentes, mercado, data UTC, URL e preço normalizado; ordena e sugere o menor por tipo identificado e unidade. Ofertas sem tamanho ficam fora do ranking. A correspondência é sugestão e requer revisão de equivalência, pois o classificador não distingue todos os cortes e preparos. A IA é opcional, usa o pipeline gratuito existente para interpretação e filtragem, preserva dados originais e informa fallback determinístico. Dados antigos continuam visíveis com sua data.

## Consequências

A análise não considera estoque, frete nem promoções condicionais. A consulta não acessa dados de tenant e não altera custos. D122 na seção 19.
