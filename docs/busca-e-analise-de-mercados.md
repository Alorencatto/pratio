# Busca e análise de preços de mercado

Guia operacional e técnico do módulo que coleta preços públicos de supermercados, grava o catálogo compartilhado e compara ofertas por alimento. A fonte de verdade das regras de produto continua em [`produto-saas.md`](produto-saas.md). As decisões estão nos ADRs [0104](decisoes/0104-monitor-de-precos-de-mercado.md) a [0114](decisoes/0114-analise-lista-alimentos-cli.md).

O módulo serve para **observar** preço. A coleta e a análise **não** alteram o custo do insumo, o histórico de preço da cozinha nem o estoque.

## 1. O que o módulo faz

Há três superfícies, com papéis diferentes:

| Superfície | Quem usa | O que faz | Grava no catálogo? | IA |
| --- | --- | --- | --- | --- |
| Coleta CLI `pnpm coleta:mercados` | Operação local | Lê páginas públicas e atualiza o catálogo global | Sim | Opt-in (`--ia` ou `--gateway`) |
| Análise CLI `pnpm analisar:mercados` | Operação local | Compara ofertas **já coletadas** e sugere o menor preço por tipo e unidade | Não | Opt-in (`--ia` ou `--gateway`) |
| Painel `/compras` | Dono e Gerente | Comparativo, ligações de insumo, configuração e pesquisa pontual | A pesquisa **não** grava; o cron atualiza o catálogo | Pesquisa: OpenRouter gratuito, se a cozinha ligar |

Fluxo típico para uma lista de alimentos:

1. Escrever um alimento por linha em `alimentos.txt`.
2. Coletar os preços dessa lista.
3. Analisar o catálogo coletado.
4. Conferir tokens e custo, se a execução usou IA.

```bash
docker compose up -d
CRAWL4AI_PYTHON=/tmp/crawl4ai-venv/bin/python pnpm coleta:mercados --lista alimentos.txt --gateway
pnpm analisar:mercados --lista alimentos.txt --gateway --saida relatorio.md
pnpm uso:ia --origem CLI_COLETA --execucoes 1
pnpm uso:ia --origem CLI_ANALISE --execucoes 1
```

A análise sozinha não busca preço novo. Se o alimento ainda não está no catálogo, o relatório sai vazio ou incompleto.

## 2. Princípios

- **Catálogo global.** `MercadoFonte`, `ProdutoMercado`, `ColetaMercado` e `OfertaMercado` não têm `tenantId`. Todos os negócios leem o mesmo catálogo, no mesmo regime da TACO.
- **Tenant só na cozinha.** `LigacaoInsumoMercado` e `ConfiguracaoPesquisaMercado` pertencem ao tenant. Query de negócio do painel usa o client com tenant; o client bruto fica em `lib/services/plataforma`.
- **Preço em centavos.** `precoCentavos` é inteiro. Datas de coleta são instantes UTC.
- **Comparação por unidade base.** Pacote de 1 kg e de 5 kg entram no mesmo ranking pelo preço por kg. Massa e volume não se cruzam. Sem tamanho identificável, a oferta fica fora da sugestão.
- **Falha isolada.** Um mercado pode falhar; os outros seguem. Na CLI, qualquer falha encerra o processo com código 1.
- **Sem contornar bloqueio.** Login, CEP autenticado, HTTP 403, ausência de preço público e `robots.txt` não são burlados. Max Atacadista e Delta falham quando a página institucional ou a loja não publica preço.
- **IA opt-in e revisável.** Sem `--ia`/`--gateway`, a CLI não chama modelo. A IA interpreta o pedido e filtra nomes; ela não inventa oferta nem altera `precoCentavos`. A correspondência continua sendo sugestão.

## 3. Mercados

A tela `/compras` e o cron usam as três lojas de Salto. A CLI pode incluir os três mercados extras.

| Código | Nome | Onde aparece | Como lê o preço | CEP / loja |
| --- | --- | --- | --- | --- |
| `PAGUE_MENOS` | Super Pague Menos | Painel, cron e CLI | Sitemap de produto e página `/p` | Salto, `13321-384` |
| `SAO_VICENTE` | São Vicente | Painel, cron e CLI | Grade das subcategorias; na coleta direcionada, `/pesquisa?q=` | Salto, `13326-000` |
| `TENDA` | Tenda Atacado | Painel, cron e CLI | Sitemap de produto; confirma Salto pelo CEP público | Salto, `13324-240` |
| `SONDA` | Sonda Delivery | Só CLI | HTML público de `/salto2` e busca da loja | Salto 2, `13327-300` |
| `MAX_ATACADISTA` | Max Atacadista | Só CLI | JSON-LD se houver preço no HTML | Sem preço público utilizável na prática |
| `DELTA` | Delta Supermercados | Só CLI | Vitrine pública, respeitando `Disallow` | Sem preço público utilizável na prática |

Particularidades que afetam o resultado:

- A Tenda proíbe `/busca?q=` e `?region_id=` no `robots.txt`. A coleta filtra o sitemap pelo slug e só grava preço quando a página pública mostra o valor da loja de Salto.
- No São Vicente, o slug de frios é `/frios-e-laticínios` (com acento). A mercearia pagina; a farinha fica em `/trigo-1`.
- A Sonda só grava oferta se a afiliação da página for `Salto 2`. Delivery Mooca ou CEP não atendido falham sem gravar preço.
- Max e Delta, sem preço público, encerram aquele mercado com mensagem clara. Na medição local isso aparece como as “2 falhas” ao final da coleta.

`--mercado` pode repetir para restringir a execução:

```bash
pnpm coleta:mercados --lista alimentos.txt --mercado TENDA --mercado SONDA --gateway
```

Códigos aceitos: `PAGUE_MENOS`, `SAO_VICENTE`, `TENDA`, `SONDA`, `MAX_ATACADISTA`, `DELTA`. Hífen vira sublinhado (`sao-vicente` → `SAO_VICENTE`).

## 4. Dados gravados

| Tabela | Model | Conteúdo |
| --- | --- | --- |
| `mercados_fonte` | `MercadoFonte` | Loja, CEP, URL base, última coleta ok e último erro |
| `produtos_mercado` | `ProdutoMercado` | SKU da loja, nome, URL, tamanho, preço atual e data da última leitura |
| `coletas_mercado` | `ColetaMercado` | Uma passagem por mercado: fila, cursor, status, falhas de parser |
| `ofertas_mercado` | `OfertaMercado` | Preço observado daquele produto naquela coleta |
| `ligacoes_insumo_mercado` | `LigacaoInsumoMercado` | Ligação por tenant entre insumo e produto de mercado |
| `configuracoes_pesquisa_mercado` | `ConfiguracaoPesquisaMercado` | CEP, mercados, alimentos padrão e IA da cozinha |
| `usos_tokens_ia` | `UsoTokensIA` | Cada chamada de IA: execução, origem, etapa, modelo, tokens, custo |

A análise CLI lê o **preço atual** de `produtos_mercado` (`precoCentavos` e `coletadoEm`). O histórico de cada passagem fica em `ofertas_mercado`.

Status da coleta: `EM_ANDAMENTO`, `CONCLUIDA`, `FALHOU`. A coleta direcionada (com alimento, `--alimento` ou `--lista`) **não** retoma nem encerra o ciclo semanal do catálogo e **não** pode ficar `EM_ANDAMENTO` ao terminar; senão o cron tentaria retomar uma fila filtrada.

## 5. Pré-requisitos

Banco local:

```bash
docker compose up -d    # Postgres 16 em localhost:5432
pnpm db:deploy          # inclui usos_tokens_ia, se a migration ainda não rodou
```

A CLI carrega `.env` com `dotenv/config`. `.env.local` não entra nesse script.

| Variável | Quando precisa | Função |
| --- | --- | --- |
| `DATABASE_URL` | Sempre | Catálogo e histórico de uso |
| `OPENROUTER_API_KEY` ou `IA_API_KEY` | `--ia` | OpenRouter gratuito |
| `AI_GATEWAY_API_KEY` ou `VERCEL_OIDC_TOKEN` | `--gateway` | Vercel AI Gateway |
| `AI_GATEWAY_MODEL` | Opcional | Padrão `google/gemini-2.5-flash-lite` |
| `AI_GATEWAY_FALLBACK_MODELS` | Opcional | Padrão `google/gemma-4-26b-a4b-it` |
| `CRAWL4AI_PYTHON` | Coleta `--ia`/`--gateway` quando o parser falha | Python com o pacote `crawl4ai` |
| `CRAWL4AI_SCRIPT` | Opcional | Padrão `scripts/crawl4ai-pagina.py` |
| `IA_TIMEOUT_MS` | Opcional | Timeout da chamada, entre 1 s e 90 s; padrão 45 s |

Sem IA, `OPENROUTER_API_KEY`, `AI_GATEWAY_API_KEY` e `CRAWL4AI_PYTHON` são dispensáveis.

O Crawl4AI não usa o `python3` do sistema. O runtime já usado nas medições locais é:

```bash
# uma vez, se o venv ainda não existir
python3.12 -m venv /tmp/crawl4ai-venv
/tmp/crawl4ai-venv/bin/pip install crawl4ai
/tmp/crawl4ai-venv/bin/crawl4ai-setup   # Playwright/Chromium, se o setup pedir

export CRAWL4AI_PYTHON=/tmp/crawl4ai-venv/bin/python
```

O helper `scripts/crawl4ai-pagina.py` respeita `robots.txt`. O TypeScript só aceita hosts públicos dos mercados configurados, recusa login/carrinho/checkout e revalida a URL depois do redirecionamento.

`--gateway` sem chave falha cedo, em português: `Vercel AI Gateway não configurado: defina AI_GATEWAY_API_KEY (ou VERCEL_OIDC_TOKEN) no ambiente.`

## 6. Lista de alimentos

`alimentos.txt` usa o mesmo formato na coleta e na análise:

- um alimento por linha;
- linha vazia é ignorada;
- linha que começa com `#` é comentário.

```text
# repor na semana
macarrão penne
molho de tomate passata
óleo de soja
cebola
alho
```

Na CLI também dá para passar o nome direto:

```bash
pnpm coleta:mercados "farinha de trigo"
pnpm coleta:mercados --alimento "farinha de trigo" --alimento acucar
pnpm analisar:mercados "peito de frango"
```

`--lista` e nomes avulsos se somam, sem repetir o mesmo alimento.

## 7. Coleta

### 7.1 Comandos

```bash
pnpm coleta:mercados
pnpm coleta:mercados --forcar
pnpm coleta:mercados --uma-vez
pnpm coleta:mercados --lista alimentos.txt
pnpm coleta:mercados --lista alimentos.txt --ia
pnpm coleta:mercados --lista alimentos.txt --gateway
pnpm coleta:mercados --ajuda
```

| Flag | Efeito |
| --- | --- |
| (sem alimento) | Ciclo do catálogo. Sem `--forcar`, segue a regra do cron: retoma coleta incompleta, inicia ciclo novo se a última coleta ok tiver 7 dias ou mais, ou pula |
| `--forcar` | Inicia ciclo novo se não houver coleta em andamento; ignora o intervalo de 7 dias |
| `--uma-vez` | Respeita o orçamento de 240 s do cron e não percorre a fila inteira |
| alimento, `--alimento`, `--lista` | Coleta direcionada: só os itens pedidos |
| `--mercado` | Restringe mercados; pode repetir |
| `--ia` | Pipeline com OpenRouter `:free` |
| `--gateway` | O mesmo pipeline no Vercel AI Gateway; implica `--ia` |

Fora da Vercel, o orçamento de 240 s só vale com `--uma-vez`. Sem essa flag, a CLI percorre a fila até o fim.

### 7.2 Coleta do catálogo completo

Sem lista, a CLI inclui os seis mercados. Para cada fonte:

1. Se há coleta `EM_ANDAMENTO`, retoma pelo cursor.
2. Se não há e a regra manda iniciar, lista as URLs públicas e cria a coleta.
3. Lê cada URL com pausa entre pedidos. HTTP 429/503 espera e tenta de novo; 404 segue para a próxima.
4. Se o parser falha e `--ia` está ativo, tenta Crawl4AI + extração por IA.
5. Grava produto e oferta. Atualiza saúde da fonte.
6. Um mercado que falha não interrompe os demais.

O cron diário `GET /api/cron/coleta-mercados` (Bearer `CRON_SECRET`) executa só as três lojas de Salto, sem IA e sem os extras da CLI.

### 7.3 Coleta direcionada

Com alimentos, o motor **não** varre o catálogo inteiro:

1. Com `--ia`/`--gateway`, a pré-análise interpreta a lista inteira de uma vez e devolve `alimentos`, `termosBusca`, `marcasDesejadas` e `termosExcluidos`. Se a IA falhar, o fallback determinístico usa os textos originais.
2. Cada mercado monta a fila:
   - São Vicente e Sonda: uma URL de pesquisa por termo;
   - Pague Menos e Tenda: URLs do sitemap cujo slug corresponde aos termos;
   - Max e Delta: vitrine pública, sem busca proibida.
3. Lê as páginas. Parser com `ErroParserMercado` e IA ativa aciona o crawler.
4. Sem IA, filtra pelo nome (tokens, tipo de produto, marca desejada, termo excluído).
5. Com IA, o pós-processamento descarta falso positivo, limpa nome e recupera tamanho, em lotes de até 25 ofertas. Preço não muda.
6. Grava só as ofertas aprovadas.

Saída típica:

```text
Pré-análise (ia/google/gemini-2.5-flash-lite): macarrão penne, molho de tomate passata, óleo de soja, cebola, alho
Coleta direcionada: macarrão penne, molho de tomate passata, óleo de soja, cebola, alho
PAGUE_MENOS: iniciar, 38 ofertas, concluída
SAO_VICENTE: iniciar, 55 ofertas, concluída
TENDA: iniciar, 33 ofertas, concluída
SONDA: iniciar, 59 ofertas, concluída
MAX_ATACADISTA: falhou: O Max Atacadista não publica preço público...
DELTA: falhou: A loja Delta não publicou preço público nesta página...
Uso de IA por etapa do pipeline (execução …)
Coleta encerrada com 2 falha(s). Os outros mercados seguiram.
```

Código 1 com Max e Delta falhos é esperado enquanto essas lojas não publicarem preço. As ofertas dos outros mercados já estão no banco.

## 8. Análise

A análise consulta o catálogo. Não dispara coleta.

### 8.1 Comandos

```bash
pnpm analisar:mercados "arroz tipo 1"
pnpm analisar:mercados arroz --ia
pnpm analisar:mercados --lista alimentos.txt
pnpm analisar:mercados --lista alimentos.txt --gateway --saida relatorio.md
pnpm analisar:mercados --ajuda
```

| Flag | Efeito |
| --- | --- |
| produto ou `--lista` | Um item, ou cada linha do arquivo |
| `--ia` | Pré-análise e filtro no OpenRouter gratuito |
| `--gateway` | O mesmo, no Vercel AI Gateway |
| `--saida arquivo.md` | Grava o Markdown; sem a flag, imprime no terminal |

### 8.2 Como a comparação funciona

Para cada alimento:

1. Sem IA, o termo original filtra o catálogo.
2. Com IA, a pré-análise roda **por alimento**, para a lista não misturar itens. Se a IA devolver um único alimento, esse texto vira a busca; se devolver vários, o termo original permanece.
3. Candidatos cujo nome cobre os tokens do alimento seguem para o filtro.
4. Com IA, o pós-processamento pode descartar falso positivo. Os dados originais de preço, URL e data permanecem.
5. `analisarPrecosMercado` agrupa por **tipo de produto** e **unidade base**, ordena pelo preço unitário e sugere o primeiro de cada grupo.

O relatório de um item usa título `#`. A lista usa `# Análise de preços da lista`, uma tabela `## Resumo` com a melhor oferta de cada grupo e o detalhe `## Análise de preços: …`.

Cada linha traz produto, mercado, preço do pacote, preço por kg/L/un, data UTC e link. Ofertas sem tamanho vão para “Sem tamanho comparável”.

### 8.3 Como ler o ranking

A sugestão é o menor preço **daquele grupo**, não necessariamente o produto que a cozinha compra.

- Farinha de pizza 5 kg pode vencer a farinha comum 1 kg no R$/kg.
- Óleo em lata de 18 L pode vencer a garrafa de 900 ml no R$/L.
- `TIPO` entra na lista de tokens ignorados e o número `1` cai porque tem um caractere. Sem o filtro da IA, `arroz tipo 1` casa com qualquer arroz.
- Tipo não identificado (`TIPO NÃO IDENTIFICADO`) e `OUTRO` ainda entram em grupos próprios. Cebola e alho costumam cair nesse caso.
- Integral, parboilizado, japonês e arbório podem permanecer no detalhe se o classificador e a IA não os separarem. Confira equivalência antes de comprar.
- Preço antigo continua visível com a data da coleta. A análise não esconde oferta só porque a última passagem de outro mercado falhou.

## 9. Painel de compras

Rotas: `/compras`, `/compras/configuracao`, `/compras/pesquisa`. APIs: `GET/PUT /api/v1/compras/configuracao` e `POST /api/v1/compras/pesquisa`. Só papéis que editam catálogo (Dono e Gerente). Cozinha não vê o módulo.

O comparativo mostra a melhor sugestão comparável mesmo sem ligação confirmada, com o selo de sugestão. A confirmação continua na aba Ligações ([ADR 0106](decisoes/0106-comparativo-com-sugestao-pendente.md)). Sem marca escrita, a tabela lista uma linha por produto comparável; o campo Marca filtra por texto ([ADR 0107](decisoes/0107-marcas-no-comparativo-de-compras.md)).

A pesquisa do painel:

- usa os alimentos enviados ou a lista salva da cozinha;
- consulta as vitrines na hora, com limite de 75 páginas por mercado e 50 s;
- aceita no máximo uma pesquisa por minuto por tenant;
- se a IA da cozinha estiver ligada, usa **somente** OpenRouter gratuito — nunca o Gateway;
- filtra no máximo 25 ofertas por mercado com IA;
- devolve o relatório na sessão; não grava catálogo, histórico nem custo.

O CEP da configuração verifica cobertura pública do Tenda. A consulta de loja não confirma que o preço da página vale para aquele CEP.

Sonda, Max e Delta podem existir no catálogo depois de uma coleta CLI. A tela `/compras` lista só Pague Menos, São Vicente e Tenda.

## 10. Inteligência artificial

### 10.1 Quando a IA entra

| Caminho | `--ia` | `--gateway` | Sem flag |
| --- | --- | --- | --- |
| Coleta CLI | OpenRouter `:free` | Gateway, créditos da conta | Determinístico |
| Análise CLI | OpenRouter `:free` | Gateway | Só o catálogo |
| `pnpm avaliar:mercados` | OpenRouter, amostra ao vivo | Gateway | Conjunto dourado offline |
| Pesquisa do painel | OpenRouter, se `usarIa` | Indisponível | Regras por nome e tipo |
| Cron | Nunca | Nunca | Determinístico |

`--ia` aceita só `openrouter/free` ou modelo `:free`. `--gateway` trava o host em `https://ai-gateway.vercel.sh`. Sem a flag, nenhuma chamada paga acontece.

### 10.2 Pipeline da coleta

1. **Pré-análise (`PRE_ANALISE`)** — interpreta o texto da CLI.
2. **Extração do crawler (`EXTRACAO_CRAWLER`)** — Crawl4AI lê a página quando o parser falha; a IA extrai uma ou várias ofertas do markdown.
3. **Pós-processamento (`POS_PROCESSAMENTO`)** — marca relevância, padroniza nome e tamanho.

A análise CLI usa pré-análise e pós-processamento. Não há crawler: o catálogo já está no banco.

Falha de IA cai no fallback determinístico e o relatório registra o aviso. JSON fora do contrato ainda entra no total de tokens daquela tentativa, se o provedor informou `usage`.

### 10.3 Custo e tokens

Cada chamada grava `usos_tokens_ia` com origem `CLI_COLETA`, `CLI_ANALISE` ou `PAINEL_PESQUISA`. Falha ao persistir o uso não interrompe a coleta nem a análise.

```bash
pnpm uso:ia
pnpm uso:ia --origem CLI_COLETA --execucoes 5
pnpm uso:ia --origem CLI_ANALISE --desde 2026-12-25 --ate 2026-12-25
pnpm uso:ia --json
```

O custo em reais é conversão conservadora do `usage.cost` informado pelo provedor (USD × 5,5), em centavos. Se o Gateway não informar custo, os tokens continuam no relatório e o gasto fica nos logs do Gateway.

Ordem de grandeza observada em 25/12/2026, lista com 5 alimentos e `--gateway`: coleta cerca de 40 chamadas e R$ 0,40; análise cerca de 16 chamadas e R$ 0,16. O valor muda com a quantidade de ofertas e com o fallback de modelo.

## 11. Avaliação do motor

```bash
pnpm avaliar:mercados
pnpm avaliar:mercados --ia --limite 3
pnpm avaliar:mercados --gateway --limite 3
```

Sem flag, mede o conjunto dourado offline (`tests/fixtures/conjunto-dourado-mercado.json`): tipo, tamanho, preço unitário e falha de parser. Com IA, inclui uma amostra ao vivo e o uso de tokens no JSON. O baseline determinístico documentado no [relatório #225](relatorios/225-motor-precos.md) subiu de 39,22% para 95,24%.

## 12. Consultas úteis no banco

Preço atual por alimento (ajuste o `ILIKE`):

```sql
SELECT f.nome AS mercado, p.nome, p.preco_centavos, p.tamanho_texto,
       p.comparavel, p.coletado_em, p.url
FROM produtos_mercado p
JOIN mercados_fonte f ON f.id = p.fonte_id
WHERE p.preco_centavos IS NOT NULL
  AND p.nome ILIKE '%penne%'
ORDER BY p.preco_centavos, f.nome;
```

Última coleta de cada mercado:

```sql
SELECT f.codigo, f.nome, c.status, c.produtos_lidos, c.falhas_de_parser,
       c.iniciada_em, c.concluida_em, c.erro
FROM coletas_mercado c
JOIN mercados_fonte f ON f.id = c.fonte_id
WHERE c.iniciada_em = (
  SELECT MAX(c2.iniciada_em) FROM coletas_mercado c2 WHERE c2.fonte_id = c.fonte_id
)
ORDER BY f.codigo;
```

Histórico de um produto:

```sql
SELECT o.coletado_em, o.preco_centavos, o.preco_por_unidade_base_centavos, c.status
FROM ofertas_mercado o
JOIN produtos_mercado p ON p.id = o.produto_id
JOIN coletas_mercado c ON c.id = o.coleta_id
WHERE p.nome ILIKE '%penne%'
ORDER BY o.coletado_em DESC;
```

Uso de IA de uma execução:

```sql
SELECT etapa, modelo, COUNT(*) AS chamadas,
       SUM(tokens_total) AS tokens, SUM(custo_centavos) AS custo_centavos
FROM usos_tokens_ia
WHERE execucao_id = 'cole-o-id-aqui'
GROUP BY etapa, modelo
ORDER BY etapa, modelo;
```

## 13. Problemas frequentes

| Sintoma | Causa provável | O que fazer |
| --- | --- | --- |
| `ModuleNotFoundError: crawl4ai` | `CRAWL4AI_PYTHON` aponta para o Python do sistema | Use o venv com Crawl4AI instalado |
| Coleta `--gateway` falha antes de começar | Falta `AI_GATEWAY_API_KEY` no `.env` | Preencha a chave; a CLI não lê `.env.local` |
| HTTP 429 no `--ia` | Pool gratuito do OpenRouter | Espere ou rode `--gateway` |
| `usos_tokens_ia` não existe | Migration pendente | `pnpm db:deploy` |
| Análise sem ofertas | Catálogo ainda sem aquele alimento | Rode a coleta da lista antes |
| Relatório mistura tipos | Token `TIPO` ignorado; classificador incompleto | Use `--ia` ou `--gateway` e revise o detalhe |
| Código 1 ao final da coleta | Max/Delta sem preço, ou outro mercado falhou | Leia a linha `falhou:`; os demais mercados seguiram |
| Cron não pega Sonda/Max/Delta | Extras só na CLI | Coleta completa ou direcionada pela CLI |
| Pesquisa do painel 429 | Limite de uma pesquisa por minuto | Aguarde o `Retry-After` |

## 14. Mapa de código

| Área | Arquivos |
| --- | --- |
| CLI | `scripts/coleta-mercados.ts`, `scripts/analisar-precos-mercados.ts`, `scripts/uso-ia.ts`, `scripts/avaliar-motor-mercado.ts`, `scripts/crawl4ai-pagina.py` |
| Coleta | `lib/services/plataforma/coleta-mercados.ts`, `coleta-mercados-cli.ts`, `coleta-mercados-direcionada.ts`, `gravar-oferta-mercado.ts`, `fontes-mercado.ts` |
| Análise | `lib/domain/analise-precos-mercado.ts`, `lib/services/plataforma/analise-precos-cli.ts` |
| Correspondência e preço | `lib/domain/filtro-alimento-mercado.ts`, `tipo-produto-mercado.ts`, `tamanho-pacote-mercado.ts`, `preco-mercado.ts` |
| Adaptadores | `lib/integrations/mercados/{pague-menos,sao-vicente,tenda,sonda,max-atacadista,delta,adaptadores,urls-selecao}.ts` |
| IA | `pipeline-ia-cli.ts`, `assistencia-mercado.ts`, `crawl4ai-publico.ts`, `ia-mercado.ts`, `openrouter-free.ts`, `openrouter-json-free.ts` |
| Uso | `lib/domain/uso-tokens-ia.ts`, `lib/services/plataforma/uso-tokens-ia.ts`, `uso-tokens-ia-cli.ts` |
| Painel | `app/(app)/compras/`, `app/api/v1/compras/{configuracao,pesquisa}/`, `lib/services/plataforma/pesquisar-precos-mercado.ts` |
| Cron | `app/api/cron/coleta-mercados/route.ts` |

## 15. Limites atuais

- Só preços públicos das lojas configuradas; sem clube, cupom, atacado por quantidade ou outra cidade.
- A coleta não atualiza custo de insumo. Quem quiser refletir o mercado no cadastro faz isso à mão, no módulo de insumos.
- Crawl4AI é local; o cron da Vercel Hobby não o executa.
- Modelo local (Ollama) ainda não entra no pipeline de mercado ([ADR 0105](decisoes/0105-motor-precos-dourado-e-ia-gratuita.md)).
- A precisão do ranking depende do nome, do tamanho no texto e da revisão humana de equivalência.

## 16. Referências

- Produto: D116 a D126 na [seção 19](produto-saas.md) de `produto-saas.md`
- ADRs: 0104, 0105, 0106, 0107, 0108, 0109, 0110, 0111, 0112, 0113, 0114
- Rastreabilidade: linhas `#224`/`#225` e CLI de mercados em [`rastreabilidade.md`](rastreabilidade.md)
- Relatório do motor: [`relatorios/225-motor-precos.md`](relatorios/225-motor-precos.md)
