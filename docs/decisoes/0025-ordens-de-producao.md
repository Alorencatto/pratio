# 0025 · Ordem diária e baixa de insumos (RF-505 e RF-803)

Com o módulo Estoque ativo, Dono, Gerente e Cozinha podem gerar uma ordem por data de entrega a partir do planejamento do dia. A geração usa o filtro de pedidos pendentes selecionado e guarda as quantidades planejadas e o consumo bruto por produto. Gerar novamente abre a ordem existente. Alterações posteriores em pedidos e fichas técnicas não recalculam a ordem.

A equipe pode salvar quantidades parciais e concluir com a quantidade real de cada produto, inclusive zero. A conclusão soma o consumo dos itens, arredonda g e ml a três casas decimais e arredonda para cima o total de cada insumo em unidades inteiras. Saldo insuficiente ou unidade incompatível bloqueiam a transação inteira. Cada baixa no histórico identifica a ordem e o usuário. Repetir a conclusão com as mesmas quantidades apenas devolve a ordem já concluída.

A ordem concluída fica disponível para consulta, sem reabertura no fluxo atual. Ordens antigas sem ficha de consumo ficam impedidas de dar baixa. A conclusão preserva o estado dos pedidos. O estoque de produtos prontos segue no RF-805.
