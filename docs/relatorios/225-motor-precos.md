# Relatório #225 — Motor de preços de mercado

- **Data:** 2026-12-21
- **Issue:** [#225](https://github.com/Alorencatto/pratio/issues/225)
- **Escopo:** CLI e regras do motor; sem mudança de UI, cron ou custo do insumo
- **Decisão:** [ADR 0105](../decisoes/0105-motor-precos-dourado-e-ia-gratuita.md) · D117

## O que rodou

### Motor determinístico e conjunto dourado

- Conjunto dourado versionado em `tests/fixtures/conjunto-dourado-mercado.json`, validado por `lib/schemas/conjunto-dourado-mercado.ts`.
- Avaliação offline reproduzível com `pnpm avaliar:mercados` (também `pnpm exec tsx scripts/avaliar-motor-mercado.ts`).
- Regras puras cobertas por testes: classificação de tipo de produto, sugestão, filtro por alimento, extração de tamanho pelo nome e pela página pública, preço por unidade base e saúde da coleta.
- Adaptadores dos três mercados ajustados para sinalizar falha de parser com `ErroParserMercado` em vez de devolver lista vazia, e a coleta registra `falhasDeParser` (migração aditiva `20261221130000_coleta_mercado_falhas_parser`).
- O comparativo devolve `semDadosDesde` e mensagem em português quando a coleta falha ou fica sem dados; a tela já existente exibe “sem dados desde DATA”.

### Crawl4AI + OpenRouter gratuito (opt-in)

- `scripts/crawl4ai-pagina.py` usa `AsyncWebCrawler` com `CrawlerRunConfig(check_robots_txt=True)`.
- `lib/integrations/mercados/crawl4ai-publico.ts` valida a URL antes e depois do crawl: apenas hosts públicos de Super Pague Menos, São Vicente e Tenda; bloqueia login, carrinho, checkout, rotas proibidas pelo `robots.txt` — incluindo `/busca?q=`, `?region_id=`, `?PS=` e `?listaId=` da Tenda.
- `lib/integrations/mercados/openrouter-free.ts` usa somente `openrouter/free` ou modelos `:free`, com contrato Zod, prompt sanitizado e sem fallback pago/TokenRouter.
- `lib/integrations/mercados/assistencia-mercado.ts` só é acionada por `pnpm coleta:mercados --ia` quando o parser falha. Cron e tela continuam usando o caminho determinístico.
- Execução real local (ambiente privado, chave nunca versionada), com dois casos do conjunto dourado:

```bash
DOTENV_CONFIG_PATH=... CRAWL4AI_PYTHON=/tmp/crawl4ai-venv/bin/python \
  pnpm exec tsx scripts/avaliar-motor-mercado.ts --ia --limite 2
```

- No teste de Crawl4AI da página da Yakult (Pague Menos), o crawl levou cerca de 0,94 s e devolveu 4.268 caracteres de markdown com o título e `R$ 14,99`.
- Na avaliação ao vivo, as duas URLs chegaram à etapa OpenRouter e falharam no provedor gratuito:
  - Pague Menos (Yakult): `ok=false`, 51,1 s, HTTP 429 no primeiro modelo `:free`, HTTP 429 no segundo e tempo limite no `openrouter/free`.
  - Tenda (farinha de trigo): `ok=false`, 49,7 s, mesmo padrão de 429 e tempo limite.
- Sondas isoladas confirmaram que o `openrouter/free` responde 200 com `usage.cost = 0` para uma chamada mínima (roteada para `recursive/flint-v1.1:free`), mas em prompt de produto o modelo esgotou tokens em raciocínio ou excedeu 45 s; outros modelos gratuitos responderam 429 ou 404 por restrição da conta/pool.
- **Cobertura ao vivo:** 0/2 extrações; custo reportado pelo provedor: 0 centavos.

## Precisão: baseline × motor atual

Baseline = regras e adaptadores anteriores à #225 avaliados no mesmo conjunto dourado. Números atuais = `pnpm avaliar:mercados`.

| Métrica | Baseline | Atual | Variação |
| --- | --- | --- | --- |
| Precisão da sugestão (relevantes/total) | 20/51 = 39,22% | 20/21 = 95,24% | +56,02 p.p. |
| Farinha láctea/biscoito sugeridos para “Farinha de trigo” | Sim | Não (somente 4 sugestões relevantes) | Corrigido |
| Tamanhos corretos | 5/12 | 12/12 | +7 |
| Páginas corretas (tamanho, comparabilidade e preço) | 1/4 | 4/4 | +3 |
| Falhas de parser/mercado detectadas | 1/3 | 3/3 | +2 |

A IA ao vivo não superou o baseline nesta medição: 0/2 no conjunto ao vivo, contra 4/4 nas páginas do conjunto determinístico. O determinístico é hoje o único caminho com precisão comprovada.

## Custo de operação

- **Serviços pagos:** R$ 0,00. O OpenRouter foi usado somente no plano gratuito; a resposta mínima retornou `usage.cost = 0`. Não há TokenRouter nem fallback pago no fluxo de mercados.
- **Limite do plano gratuito:** pool compartilhado com cerca de 50 requisições por dia e 20 por minuto; os modelos gratuitos sofrem 429/timeout com frequência e não garantem disponibilidade.
- **Latência:** cada tentativa ao vivo consumiu ~50 s para falhar; com até 4 modelos gratuitos por página, o custo em tempo cresce rápido.
- **Infraestrutura:** Crawl4AI exige Python 3.12 + Playwright/Chromium instalados localmente (runtime `/tmp/crawl4ai-venv` nesta avaliação). Não cabe no cron Hobby de 240 s e não foi ligado na Vercel nem na tela.
- **Escalonamento futuro:** um modelo local em worker próprio muda o custo para infraestrutura dedicada; não foi medido nesta issue.

## Riscos de `robots.txt` e CEP

- **Controles presentes:** `check_robots_txt=True`, allowlist dos três hosts, bloqueio de caminhos privados e rotas proibidas da Tenda/Pague Menos, revalidação da URL final após redirecionamento, limite de markdown e validação Zod da saída. Nada disso contorna login, CEP autenticado, 403 ou WAF.
- **Tenda:** continua sem `/busca?q=` e sem `?region_id=`. Preço só entra quando a página pública mostra o valor da loja de Salto; falha de CEP vira erro isolado e “sem dados desde DATA”.
- **Risco residual:** renderizar JS com navegador gera mais requisições e pode ser interpretado como carga ou automação pelos sites, mesmo respeitando `robots.txt`. O limite de taxa deve permanecer conservador.
- **CEP/região:** a página pode pedir CEP ou login; o modelo é instruído a devolver `precoCentavos: null` nesses casos, mas uma extração de LLM não garante sozinha que o preço é o de Salto. Por isso a sugestão segue com confirmação humana e nunca altera `Insumo` ou `InsumoPrecoHistorico`.

## Recomendação

**Adiar** a adoção operacional da esteira Crawl4AI + OpenRouter gratuito como fallback automático de produção. O motor determinístico entregue nesta issue já eleva a precisão de 39,22% para 95,24% e resolve correspondência, tamanho e mensagens de falha sem custo variável.

Manter o caminho `--ia` apenas como opt-in de avaliação local/CLI até haver uma medição ao vivo com amostra maior e disponibilidade estável; se o objetivo for não depender de API externa, reavaliar com modelo local em worker, conforme a própria issue. Após essa nova medição, decidir entre adotar em produção ou recusar a esteira.

## Validação e garantias

- Testes unitários dos arquivos afetados: 17 arquivos, 84 testes passando.
- `pnpm typecheck` e `pnpm lint` verdes.
- Nenhum teste ou execução de coleta grava `Insumo` ou `InsumoPrecoHistorico`; o teste de coleta assistida verifica chamadas somente às tabelas de mercado.
- Migração apenas adiciona `falhasDeParser` com default 0 em `ColetaMercado`.
