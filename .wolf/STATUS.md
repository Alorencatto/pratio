# Session Status

**Updated:** 2026-12-21
**Focus:** #227 (marcas no comparativo) + novos mercados na CLI (Sonda, Max Atacadista, Delta) com pipeline IA → Crawler → Pós-IA.

## Done nesta sessão
- #227 concluída: campo **Marca** e linhas por produto no comparativo de `/compras` (ADR 0107, D119).
- Adicionados `SONDA`, `MAX_ATACADISTA` e `DELTA` em `CodigoMercadoSalto` (`20261221150000_novos_mercados_cli`) e em `FONTES_EXTRAS_CLI`, mantendo a interface `/compras` intacta (ADR 0108, D120).
- Implementados adaptadores `sonda.ts`, `max-atacadista.ts` e `delta.ts` respeitando o `robots.txt` por host no `crawl4ai-publico.ts`.
- Implementado pipeline de 3 estágios na CLI (`--ia`): pré-análise do texto (`analisarRequisicaoCliComIA`) → crawler com extração de múltiplas ofertas (`extrairOfertasAssistidasMercado`) → pós-processamento com IA (`posProcessarOfertasCliComIA`), com fallback determinístico e sem alterar `precoCentavos` ou `Insumo`.

## Next
- Configurar `OPENROUTER_API_KEY` e `CRAWL4AI_PYTHON` (com `crawl4ai` instalado) para rodar `pnpm coleta:mercados "farinha de trigo dona benta" --ia` ao vivo nos seis mercados.
- Abrir PR da branch `227-2`.

## Notes
- Sonda Delivery já responde com HTML SSR público sem precisar de crawler; Delta (SPA Angular) e Max Atacadista (portal institucional) delegam ao Crawl4AI + IA quando `--ia` está ativo.
