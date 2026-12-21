# 0104 — Monitor de preços públicos de mercado em Salto

- **Status:** aceita
- **Data:** 2026-12-21
- **Issue:** #224

## Contexto

A issue pede comparar o custo cadastrado do insumo com preços públicos de Super Pague Menos, São Vicente e Tenda em Salto/SP. O catálogo é o mesmo para todos os negócios; o custo do insumo não pode mudar com a coleta. A Tenda publica preço regional e o `robots.txt` proíbe `/busca?q=` e `?region_id=`. O plano Hobby da Vercel só aceita cron no máximo diário (ADR 0035).

## Decisão

1. `MercadoFonte`, `ProdutoMercado`, `ColetaMercado` e `OfertaMercado` são globais, sem `tenantId`, no mesmo regime de leitura da TACO. A escrita fica em `lib/services/plataforma`. `LigacaoInsumoMercado` é por tenant.
2. Super Pague Menos usa `superpaguemenos.com.br` (sitemap de produto e página `/p`). São Vicente lê a grade pública das subcategorias do menu, com o caminho acentuado `/frios-e-laticínios`, e pagina a grade. A Tenda parte do sitemap de produtos, confirma a loja de Salto pelo endpoint público de CEP e só grava preço quando a página não exige CEP autenticado. Sem isso, o adaptador falha sozinho e a tela mostra “sem dados desde DATA”. Pedido com HTTP 429 ou 503 espera e tenta de novo; URL 404 segue para a próxima.
3. A coleta é retomável por cursor, com pausa entre pedidos. O cron diário inicia o ciclo se a última coleta ok tiver 7 dias ou mais; nos outros dias só avança coleta incompleta. O botão manual dispara no máximo uma vez a cada 24 h, no catálogo compartilhado. O mesmo fluxo roda na linha de comando com `pnpm coleta:mercados`: sem `--forcar` segue as regras do cron; com `--forcar` inicia ciclo novo se não houver coleta em andamento, sem o limite de 24 h da tela. Fora da Vercel o orçamento de 240 s só vale com `--uma-vez`.
4. A coleta pode ser limitada a um alimento ou a uma lista: no CLI com o nome, `--alimento` ou `--lista arquivo.txt`; na tela, pelo campo Alimento ou pela lista de compras do tenant. Super Pague Menos e Tenda filtram o sitemap pelo slug, sem usar busca proibida. São Vicente, na coleta direcionada, usa a pesquisa pública `/pesquisa?q=` — o `robots.txt` da loja não existe e a primeira página da mercearia não lista farinha. A coleta direcionada não retoma nem encerra o ciclo semanal e não usa o limite de 24 h do catálogo completo.
5. Pacotes comparam pelo preço na unidade base (1 kg e 5 kg pelo preço por kg). Sem tamanho, a oferta fica “não comparável”. Massa e volume não se cruzam.
6. Compras é item CORE do menu, visível só para Dono e Gerente. A rota `/compras` usa shadcn/ui. A coleta nunca grava `Insumo` nem `InsumoPrecoHistorico`.

## Consequências

- Migração aditiva `20261221120000_monitor_precos_mercado`.
- Falha de um mercado não interrompe os outros.
- Sem Max Atacadista, outras cidades, clube/cupom ou atacado por quantidade nesta entrega.
