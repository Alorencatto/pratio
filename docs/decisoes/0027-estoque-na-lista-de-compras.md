# 0027 · Saldo na lista de compras (RF-504, RF-801, #44)

Com Estoque ativo, a necessidade bruta é calculada como antes. A falta é a necessidade menos o saldo registrado, com piso zero. Arredondamos a falta para cima em embalagens inteiras e calculamos o custo correspondente. Sem o módulo ativo ou sem saldo cadastrado para o insumo, o cálculo usa zero.

Cada versão registra necessidade, saldo e falta na unidade base. Linhas cobertas pelo saldo aparecem para conferência. O checklist, o progresso e os compartilhamentos incluem apenas itens a comprar. Uma lista totalmente coberta já nasce concluída. A geração consulta o saldo e não cria reservas nem movimentações.

Produção e o painel Comprar em Hoje usam a mesma estimativa atual. Para atualizar uma lista salva com o saldo atual, gere outra versão.
