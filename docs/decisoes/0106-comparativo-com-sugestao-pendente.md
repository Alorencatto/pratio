# 0106 — Comparativo de mercado mostra a sugestão enquanto a ligação está pendente

- **Status:** aceita
- **Data:** 2026-12-21
- **Issue:** #224 / #225

## Contexto

A coleta grava o catálogo global, mas o comparativo só exibia preço com `LigacaoInsumoMercado` confirmada. Sem ligação, a célula ficava “não comparável”, mesmo com ofertas recém-coletadas. A confirmação humana continua necessária para travar o SKU; a tela, porém, precisa mostrar o resultado da coleta.

## Decisão

1. Sem ligação confirmada, o comparativo usa a melhor sugestão comparável do motor determinístico e mostra o preço por unidade base com o selo “sugestão”.
2. A ligação confirmada continua prevalecendo. `NAO_VENDIDO` não sugere outro produto.
3. A confirmação permanece na aba Ligações. A coleta continua sem gravar `Insumo` nem `InsumoPrecoHistorico`.
4. Oferta gravada depois da última falha não fica escondida por `ultimoErro` antigo. A coleta direcionada bem-sucedida limpa `ultimoErro` e não marca `ultimaColetaOkEm`, para não encerrar o ciclo semanal.

## Consequências

- D118.
- O preço sugerido entra no menor preço e na economia até a confirmação.
