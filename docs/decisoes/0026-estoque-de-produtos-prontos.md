# 0026 · Estoque de produtos prontos (RF-805, RF-408)

Com Estoque ativo, Dono, Gerente e Cozinha consultam saldo, mínimo e histórico no painel Produtos prontos. O controle é individual. Salvar o mínimo ou registrar uma movimentação inicia o controle. Uma contagem de zero também pode iniciá-lo. Produtos sob encomenda podem continuar sem controle.

Concluir uma ordem credita a quantidade produzida dos produtos controlados na mesma transação que baixa os insumos. Marcar um pedido como Pronto debita apenas os produtos controlados. Saldo insuficiente impede a mudança de estado. Voltar para Em produção ou cancelar com Estoque ativo repõe a baixa registrada para aquele pedido. As movimentações manuais e automáticas guardam saldo anterior, saldo atual e o motivo. As automáticas identificam o pedido ou a ordem.

O fluxo usa os modelos existentes. A integração do saldo de insumos à lista de compras está registrada no [ADR 0027](0027-estoque-na-lista-de-compras.md).
