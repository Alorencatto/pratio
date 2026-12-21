# 0108 — Novos mercados (Sonda, Max Atacadista e Delta) e pipeline IA → Crawler → Pós-IA na CLI

- **Status:** aceita
- **Data:** 2026-12-21
- **Referência:** solicitação direta do dono (motor CLI)

## Contexto

O motor de coleta via CLI cobria apenas Super Pague Menos, São Vicente e Tenda, com a IA atuando só como fallback pontual de produto único quando o parser falhava (ADR 0105). O dono pediu incluir **Sonda Delivery** (`sondadelivery.com.br/delivery`), **Max Atacadista** (`maxatacadista.com.br`) e **Delta Supermercados** (`loja.deltasuper.com.br`) com foco exclusivo na CLI (sem alterar a interface `/compras`), e evoluir a busca para um pipeline em três estágios: pré-análise do texto da requisição com IA → crawler → pós-processamento das ofertas com IA.

## Decisão

1. `CodigoMercadoSalto` ganha `SONDA`, `MAX_ATACADISTA` e `DELTA` via migration aditiva `20261221150000_novos_mercados_cli`. `garantirFontesDeSalto()` continua expondo apenas as três lojas originais para a tela `/compras` e o cron; `garantirFontesDeMercado({ incluirExtrasCli: true, codigos })` habilita os seis mercados na CLI, com filtro opcional `--mercado <CODIGO>`.
2. Cada novo adaptador respeita o `robots.txt` real da loja (`ROTAS_PROIBIDAS_SONDA`, `ROTAS_PROIBIDAS_MAX`, `ROTAS_PROIBIDAS_DELTA` e validação por host no `crawl4ai-publico.ts`):
   - **Sonda Delivery** lê o HTML SSR público de `/delivery/busca/<termo>` e `/sitemap.xml` (`/delivery/categoria/...`).
   - **Max Atacadista** lê JSON-LD quando presente nas páginas públicas e lança `ErroParserMercado` quando o portal web institucional não trouxer preço no HTML estático, delegando ao crawler + IA quando `--ia` estiver ativo.
   - **Delta Supermercados** respeita os `Disallow` (`/busca`, `/buscas`, `/filtro`, `/produtos/*`), lê a vitrine pública e lança `ErroParserMercado` na SPA Angular vazia para acionar o Crawl4AI (`check_robots_txt=True`) + extração de múltiplas ofertas por IA.
3. Na CLI com `--ia`, a coleta direcionada executa três estágios:
   - **Pré-análise (`analisarRequisicaoCliComIA`)**: interpreta o texto bruto do CLI em `alimentos`, `termosBusca`, `marcasDesejadas` e `termosExcluidos` (OpenRouter `:free` / `openrouter/free`, com fallback determinístico em falha).
   - **Crawler (`extrairOfertasAssistidasMercado`)**: extrai uma ou várias ofertas de páginas renderizadas pelo Crawl4AI.
   - **Pós-processamento (`posProcessarOfertasCliComIA`)**: descarta falsos positivos, limpa nomes e recupera `tamanhoTexto` sem nunca inventar ofertas nem alterar `precoCentavos` (com fallback determinístico em falha).
4. Nenhuma execução grava `Insumo` nem `InsumoPrecoHistorico`.

## Consequências

- D120 na seção 19.
- Interface `/compras` permanece inalterada nesta etapa.
- Delta (SPA) e Max Atacadista (institucional) dependem do Crawl4AI + chave OpenRouter `:free` para extração assistida quando não há HTML estático com preço; falhas ficam isoladas por mercado.
