# 0105 — Motor de preços de mercado: regras determinísticas, conjunto dourado e fallback opt-in gratuito

- **Status:** aceita
- **Data:** 2026-12-21
- **Issue:** #225

## Contexto

A #224 entregou o monitor de preços públicos de Super Pague Menos, São Vicente e Tenda em Salto/SP. A coleta comparava por tokens amplos, o tamanho do pacote vinha só do nome e parsers vazios podiam passar sem sinalizar falha. A #225 pede melhorar a assertividade sem IA primeiro, documentar um conjunto dourado com baseline, corrigir a apresentação de falhas e investigar Crawl4AI + LLM como apoio. O dono restringiu a investigação ao CLI, ao OpenRouter no plano gratuito e à página pública, sem UI/cron novos e sem alterar custo do insumo.

## Decisão

1. A correspondência e o filtro classificam o tipo comercial do produto (`tipo-produto-mercado`, `sugestao-produto-mercado`, `filtro-alimento-mercado`): “Farinha de trigo” não sugere farinha láctea nem biscoito. A sugestão segue como apoio, com confirmação humana.
2. O tamanho do pacote é extraído por regra pura no nome e na página pública (`tamanho-pacote-mercado`, `tamanho-pagina`), cobrindo multipack, “pct”, peso drenado, soma de medidas e unidades físicas. Quando legível, o produto entra no preço por unidade base; massa e volume não se cruzam.
3. O conjunto dourado `tests/fixtures/conjunto-dourado-mercado.json` tem baseline, casos de sugestão, tamanho, página e falha, e é avaliado por `pnpm avaliar:mercados` / `scripts/avaliar-motor-mercado.ts`. Resultado da #225: precisão de sugestão 39,22% → 95,24%, tamanhos 5/12 → 12/12, páginas 1/4 → 4/4 e falhas detectadas 1/3 → 3/3.
4. Adaptadores sinalizam parser inválido com `ErroParserMercado`; `ColetaMercado.falhasDeParser` (migração aditiva `20261221130000_coleta_mercado_falhas_parser`) e `avaliarSaudeDaColeta` detectam parser vazio, queda brusca de ofertas ou grade sem preço. A fonte registra `ultimaFalhaEm`/`ultimoErro` e o comparativo expõe `semDadosDesde` com mensagem clara em português. Nenhuma coleta grava `Insumo` ou `InsumoPrecoHistorico`.
5. Crawl4AI + OpenRouter gratuito ficam como fallback **opt-in somente pela CLI** (`pnpm coleta:mercados --ia`), acionado apenas quando o parser falha. O helper Python respeita `robots.txt` (`check_robots_txt=True`); o TypeScript restringe hosts públicos das três lojas, rejeita login/carrinho/rotas proibidas (incluindo `/busca?q=` e `?region_id=` da Tenda), revalida a URL final após redirecionamento e sanitiza o markdown no prompt. O cliente OpenRouter aceita somente `openrouter/free` ou `:free`, valida a resposta com Zod, não usa TokenRouter nem fallback pago e devolve erro claro em falha. Cron e tela não usam esse caminho.
6. Conforme `docs/relatorios/225-motor-precos.md`, a adoção operacional do fallback gratuito fica **adiada**: na avaliação ao vivo, Crawl4AI leu as páginas, mas o pool gratuito devolveu 429/timeout nas duas tentativas (~50 s cada, custo zero). O motor determinístico é o caminho padrão.

## Consequências

- Migração aditiva `20261221130000_coleta_mercado_falhas_parser`.
- Relatório em `docs/relatorios/225-motor-precos.md`; decisão registrada como D117 na seção 19.
- Sem alteração de UI, cron, custo de insumo ou escrita em `Insumo`/`InsumoPrecoHistorico` nesta issue.
- O fallback `--ia` depende de Python com Crawl4AI local e de cota gratuita do OpenRouter; pode ser reavaliado com modelo local em worker ou nova medição antes de adoção em produção.
