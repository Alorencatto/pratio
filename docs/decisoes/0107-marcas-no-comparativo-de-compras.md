# 0107 — Marcas e linhas por produto no comparativo de compras

- **Status:** aceita
- **Data:** 2026-12-21
- **Issue:** #227

## Contexto

Com a ADR 0106, o comparativo de `/compras` mostrava uma única linha por insumo, escolhendo apenas um produto por mercado quando a ligação estava pendente e omitindo o nome completo do produto (`ProdutoMercado.nome`). Como a marca e o tamanho do pacote vivem no nome do produto e não em coluna própria, o dono não conseguia ver quais marcas haviam sido encontradas nem comparar uma marca específica entre mercados e tamanhos.

## Decisão

1. A aba Comparativo ganha o campo **Marca** ao lado de **Alimento**, aplicado ao sair do campo ou pressionar Enter. Vazio lista todas as ofertas comparáveis aceitas pelas regras determinísticas da #225 para cada insumo.
2. Com texto em **Marca**, entram apenas os produtos compatíveis com o insumo cujo `ProdutoMercado.nome` contém o texto informado (sem diferenciar maiúsculas ou acentos). Sem correspondência, a lista fica vazia com aviso curto, sem recair na sugestão mais barata.
3. A tabela exibe uma linha por produto encontrado (agrupando ofertas de mercados distintos apenas quando compartilham o mesmo nome normalizado e tamanho na unidade base), mantendo o nome completo do produto e o nome do insumo visíveis, sem inventar coluna `marca`.
4. Mercado que não possui o produto daquela linha fica vazio (`—`), sem copiar o preço de outra marca. `menor` e `economia` são calculados pelos preços visíveis da linha; **Onde economizo mais** ordena os alimentos pela maior economia entre suas linhas visíveis.
5. A ligação confirmada permanece salva, identificada na linha (`confirmada`) e sem o selo `sugestão` na célula confirmada, enquanto as demais marcas continuam visíveis como `sugestão`. Digitar marca não confirma ligação, não altera `Insumo` e não grava `InsumoPrecoHistorico`.

## Consequências

- D119 na seção 19.
- Sem migração de banco: usa `ProdutoMercado.nome` existente.
- Classificação de tipo em `tipo-produto-mercado` também exclui trigo para quibe de `FARINHA_TRIGO`.
