# 0102 — Compras por fornecedor na lista da semana

- **Status:** aceita
- **Data:** 2026-12-19
- **RFs:** RF-504, RF-508
- **Issue:** #199

## Contexto

A lista de compras já congela o fornecedor padrão de cada insumo (`fornecedorSnapshot`) e arredonda a falta em embalagens inteiras, mas a tela, o texto e o PDF agrupavam só por categoria. O produtor compra por fornecedor ou mercado.

## Decisão

1. A lista alterna o agrupamento entre **Categoria** e **Fornecedor**. O agrupamento por fornecedor usa o retrato congelado da versão; mudar o cadastro depois não reagrupa a lista. Itens sem fornecedor ficam em **Sem fornecedor**, ao final.
2. Copiar, WhatsApp e PDF reutilizam o texto e a exportação existentes. O parâmetro `agrupar=fornecedor` pede o mesmo agrupamento da tela. Sem o parâmetro, permanece o agrupamento por categoria.
3. Quantidades seguem em embalagens. Custo por item e total estimado continuam só para Dono e Gerente (D50). A Cozinha agrupa e compartilha sem nenhum campo de custo.
4. No topo da Produção, **Gerar lista da semana** usa o atalho de período `semana` já existente e abre ou reabre a lista daquela semana, sem criar versão nova.

## Consequências

- Sem mudança de schema.
- A versão da lista não muda ao alternar o agrupamento.
- Libera a compra organizada por fornecedor na Fase 2, sem filtro persistido nem pedido de compra.
