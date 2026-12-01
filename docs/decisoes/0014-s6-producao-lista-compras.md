# 0014 — Contratos de produção e compras da S6

- Status: aceita pelo dono do produto.
- Data: 2026-12-01.
- Contexto: a seção 10.11 reaplicava fator de correção ao insumo direto, contrariando D30. A S6 precisava fixar o snapshot da lista e a visibilidade de custos.
- Decisão:
  - RF-503: `ProdutoItem` de insumo expressa quantidade bruta. Não reaplicar FC. Em `ReceitaItem`, inclusive de sub-receita, aplicar FC uma vez apenas quando `quantidadeEhBruta = false`. Exemplo com uma receita de rendimento unitário integralmente usada pelo produto: 200 g diretos mais 100 g líquidos da receita com FC 1,2 requerem 320 g brutos por produto; se os 100 g da receita já forem brutos, requerem 300 g.
  - RF-504: a geração congela período, pedidos e quantidades considerados, inclusão de pendentes, necessidade bruta, unidade, tamanho e preço da embalagem, embalagens arredondadas para cima e custo estimado. Mudanças posteriores não recalculam a lista. Para o mesmo período, abrir a versão mais recente; “Gerar nova lista” cria outra versão sem apagar a anterior ou suas marcações. Marcar comprado altera apenas esse estado.
  - RF-501–504 e RF-508: Dono e Gerente veem custos. Cozinha vê produção e lista, marca e compartilha quantidades sem custos. Atendente e Entregador não acessam essas funções. A mesma projeção vale para API, interface, texto e PDF.
  - “Produção” da S6 significa necessidade planejada; quantidade efetivamente produzida e baixa de estoque permanecem RF-505 (F2).
- Consequências: o schema da seção 9 foi ampliado antes da migration da S6. A implementação e os testes devem cobrir os três caminhos de insumos, versionamento e ausência de custos nas respostas restritas.
