# 0028 · Painel financeiro e margens (RF-901/902, #45)

Com o módulo Financeiro ativo, Dono e Gerente consultam o painel por data de entrega. O filtro começa no primeiro dia do mês corrente e vai até hoje no fuso do negócio. A consulta inclui pedidos confirmados, em produção, prontos, em rota e entregues. Pendentes e cancelados ficam fora.

Faturamento soma o total desses pedidos, incluindo taxa de entrega. Recebido soma pagamentos atualmente confirmados, limitado ao valor de cada pedido. A receber é a diferença. O ticket médio é arredondado em centavos. Trata-se de uma visão por pedidos do período, independentemente da data em que foram pagos.

A margem segue o cálculo do detalhe do pedido. A receita de produtos desconta o desconto e deixa de fora a taxa de entrega. Subtraem-se o custo registrado no pedido e as taxas estimadas sobre pagamentos confirmados, usando a configuração financeira atual. Por produto, desconto e taxas são distribuídos proporcionalmente ao valor bruto dos itens, em centavos. Com valor bruto zero, a taxa é rateada por quantidade. O percentual usa a receita líquida de produtos e fica indisponível quando ela é zero.

Os modelos atuais já guardam os custos históricos necessários. Lançamentos avulsos, rankings, segmentos e exportação CSV seguem no escopo restante da #45.
