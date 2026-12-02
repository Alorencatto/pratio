# ADR 0038 — Formulários de produto, receita e pedido densos para desktop

- **Status:** aceita
- **Data:** 2026-12-02
- **RFs:** RF-201, RF-203, RF-204, RF-205, RF-401
- **Pedido do dono:** repaginar só o painel do produtor nos formulários de produto, receita e pedido, com 1440×900 como viewport de referência.

## Contexto

O produtor monta produtos, receitas e pedidos sentado, no computador, repetindo a mesma tarefa várias vezes ao dia. Os formulários atuais foram desenhados para o celular: uma coluna, alvos de 44 px em tudo, formulário preso em 640–1080 px, calculadora dentro de `Collapsible` e resumo num rodapé fixo que cobre campos. Em 1440×900 a pessoa precisa rolar para ver o resultado do que acabou de digitar.

## Decisão

1. **Escopo:** só `/produtos/novo`, `/produtos/[id]`, `/receitas/nova`, `/receitas/[id]`, `/pedidos/novo` e `/pedidos/[id]/editar`. Vitrine, checkout, acompanhamento do pedido, navegação inferior e FAB continuam como estão (mobile first).
2. **Regras revogadas nestas telas:**
   - [`docs/produto-saas.md` §12.1](../produto-saas.md#121-direção-visual): "mobile first", "menos colunas" e "alvos ≥ 44 px" em tudo. Nestas telas o alvo é o desktop; o alvo mínimo é 24 px (WCAG 2.2 2.5.8 AA). Os 44 px continuam valendo no shell do celular (`app/globals.css`, `max-width: 768px`).
   - [`docs/produto-saas.md` §21.5](../produto-saas.md#215-layout-e-shells): "formulário curto mantém 640 mesmo em tela larga". Nestas telas o formulário ocupa a largura útil, com coluna de trabalho + painel lateral.
   - [`docs/superpowers/specs/2026-12-02-repaginacao-ui_6a1e.md`](../superpowers/specs/2026-12-02-repaginacao-ui_6a1e.md): a meta "parecer um produto de cozinha no celular" não vale para estas telas.
3. **Layout:** grade de duas colunas a partir de 1024 px (`.pratio-painel-form` em `app/globals.css`): coluna de trabalho à esquerda e painel de resumo à direita, `position: sticky`, com o botão Salvar. A ordem do DOM é a ordem da tarefa (o que é → do que é feito → quanto custa e quanto cobra → o que o cliente vê), então Tab segue a mesma ordem; a grade só posiciona. A lista longa (composição, itens do pedido) rola dentro da própria região (`.pratio-lista-rolavel`). Abaixo de 1024 px a grade vira uma coluna na mesma ordem, sem rodapé fixo; o resumo fica no fluxo e não cobre campo. A decisão de colunas é de CSS, não de `useMediaQuery`, para não desenhar o layout errado no primeiro paint.
4. **Densidade:** campos curtos e relacionados na mesma linha (IBM Carbon), grupo com título, rótulo acima do campo, placeholder só como exemplo. Nada de `Collapsible` em cima da calculadora.
5. **Validação:** só a parte de validação do GOV.UK: erro no envio, `ResumoDeErros` no topo com foco e links para os campos, mensagem no campo vinda dos `details` do 422 que o servidor já devolve, valor digitado preservado. O `ResumoDeErros` deixou de usar `div` crua.
6. **Resumo por tela, só com o que o domínio já oferece (sem campo novo no banco):**
   - Produto: custo (ingredientes, embalagem, mão de obra, indiretos), preço sugerido, margem alvo, preço praticado, margem real e lucro, pela simulação existente (`/api/v1/produtos/simular-preco`).
   - Receita: receita não tem preço. O resumo mostra custo total, rendimento útil e custo por unidade de rendimento, calculados no cliente com as funções puras de `lib/domain/receita.ts` e o custo dos insumos e sub-receitas que a página já pode ver (`podeVerCusto`). O valor gravado continua sendo o do servidor.
   - Pedido: subtotal, desconto, taxa de entrega e total; custo e margem do pedido (`custoDoPedido`, `margemDoPedido` de `lib/domain/pedido.ts`) só para quem pode ver custo, com margem **antes das taxas de pagamento**, porque o pedido novo ainda não tem pagamento.
   - Foto do produto: `Produto.imagemUrl` existe, mas não há upload; o envio de foto fica para a #102 e a seção "O que o cliente vê" mostra só a descrição e um aviso.
7. **Bug corrigido junto:** a unidade escolhida na composição do produto era ignorada (gravava a unidade base do insumo; 0,2 KG virava 0,2 G). A regra foi para `components/produtos/composicao.ts`, com teste.

## Consequências

- Estas três telas passam a ter um padrão próprio (painel denso) diferente do resto do backoffice, que segue §12.1 e §21.5 até nova decisão.
- O plano mobile-first de formulários da #101 continua valendo para as demais telas e para a vitrine/checkout; nestas três, vale esta ADR.
- No celular as telas não quebram, mas não são otimizadas: o resumo fica abaixo da composição, no fluxo.
- Referências aplicadas pelo critério, não pelo visual: [IBM Carbon, Forms](https://carbondesignsystem.com/patterns/forms-pattern/), [Shopify Polaris](https://polaris.shopify.com/), [NN/g, Web form design](https://www.nngroup.com/articles/web-form-design/), WCAG 2.2 (1.3.2, 2.4.3, 2.4.11, 2.5.8, 3.3.1, 3.3.2).
