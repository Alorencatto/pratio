# ADR 0053 — Pedidos no padrão visual do painel

- **Status:** aceita
- **Data:** 2026-12-04
- **RFs:** RF-402, RF-403
- **Substitui:** a exceção visual do [ADR 0049](0049-shadcn-no-piloto-de-pedidos.md)

## Contexto

O piloto shadcn em `/pedidos` deixou o kanban e a lista fora do restante do painel: tabela e cards próprios, busca com rótulo cru e quadro carregando os pedidos mais antigos (limite 50, sem data). A operação do dia ficava escondida. O kanban continua sendo a visão padrão (ADR 0042); o que muda é a casca e o recorte.

## Decisão

1. **Astryx em `/pedidos`**, como no resto do painel. A lista espelha receitas (ADR 0050): `Table` no desktop, `CartaoDeLista` no celular, cursor e `LIMITE_PADRAO_LISTA` (15).
2. **O quadro** usa `Card` do Astryx, com arrasto no desktop e abas no celular. Cada card mostra cliente, itens, pagamento e o botão do próximo passo. O menu segue para saltos, voltas e cancelamento.
3. **Período padrão: os próximos 7 dias** (entrega), porque o pedido novo nasce no dia seguinte. Atalhos: Hoje, Amanhã e Todos. Datas digitadas viram período personalizado. O quadro pede até 100 pedidos do período (`LIMITE_QUADRO_PEDIDOS`) e avisa se ainda houver mais.
4. A visão (kanban ou lista) fica na URL. Kanban continua o padrão quando `visao` está ausente.

## Consequências

- O diretório `components/pedidos/ui` (shadcn) sai de uso.
- Quem abrir `/pedidos` sem datas vê os próximos 7 dias, não o histórico inteiro. “Todos” devolve o recorte antigo, paginado na lista.
- A API, sem `limite`, passa a devolver 15. O quadro envia 100.
