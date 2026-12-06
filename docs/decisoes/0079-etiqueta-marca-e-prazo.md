# 0079 — Etiqueta com marca, prazo em destaque e porções calculadas

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-211, RF-1006
- **Issues:** #160, #162, #163

## Contexto

A nutricionista pediu validade legível como data, porções calculadas e etiqueta com a marca como diferencial. A ADR 0051 mantinha o PDF térmico como padrão e a colorida como opção.

A #162 pediu registrar “RF-1005”, mas esse ID já cobre vitaminas/minerais (#72). O RF novo das porções é **RF-1006**.

## Decisão

1. **#160 / RF-211:** bloco `Fab: dd/mm/aaaa · Val: dd/mm/aaaa` (e `Lote:` quando houver) abaixo do nome; rodapé sem validade repetida; campo de fabricação no painel (padrão = hoje no fuso).
2. **#162 / RF-1006:** `porções = peso líquido ÷ porção` só com porção em g; selo calculado/manual e “Voltar ao automático”; sem coluna nova no banco.
3. **#163 / RF-211:** com logo cadastrado, o download padrão é a etiqueta **colorida com marca** (produto e lote do cardápio); opção P&B; pré-visualização no painel; sem logo, convite para Configurações e PDF térmico/nome. Atualiza a ADR 0051 (padrão deixa de ser só térmico).

## Layout (referência visual da #163)

A etiqueta colorida/P&B segue o modelo da imagem anexada na issue: logo centralizado, nome do produto, Fab/Val, peso e porção com ícones, caixa bege de ingredientes/alergênicos, tabela com subcabeçalho de porções, rodapé com validade/produtor e “Consuma fresco”, nota legal e checklist. Sem QR (fora de escopo).

## Consequências

- Endpoint `etiqueta-pdf` aceita `fabricacao`, `formato=colorida|termica|pb` e default conforme logo.
- Lote do cardápio monta um PDF multipágina com `acrescentarEtiquetaAoPdf` (marca em cada página quando houver logo).
