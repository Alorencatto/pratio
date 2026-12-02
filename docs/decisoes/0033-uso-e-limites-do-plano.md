# 0033 · Contadores de uso e limites (RF-007, #24)

Pedidos contam pela data de criação no mês civil no fuso do negócio, incluindo cancelados. Produtos contam quando ativos. A abertura de vagas na equipe considera membros ativos e convites vigentes ainda não aceitos. Limite nulo significa ilimitado.

A consulta de assinatura informa uso e avisa aos 80%. O servidor verifica o limite dentro da transação da criação de pedido manual ou público, criação ou reativação de produto ativo e convite. Uma trava por negócio serializa as criações concorrentes. A suspensão impede essas operações, a vitrine exibe indisponibilidade temporária e o token de acompanhamento de pedidos anteriores segue válido.

O catálogo de acesso comercial e a transição por inadimplência dependem do fechamento do fluxo de cobrança.
