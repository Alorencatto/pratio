# ADR 0061 — Lotes e validade no estoque

**Estado** — Aceito  
**Requisito** — RF-807 ([#131](https://github.com/Alorencatto/pratio/issues/131), [#117](https://github.com/Alorencatto/pratio/issues/117))

Cada entrada cria um lote. A validade pode ser obrigatória para novas entradas por item. A produção usa os dias de validade do produto a partir da data da ordem, com opção de informar a data do lote. A etiqueta selecionada no estoque imprime a data registrada.

Os saldos continuam disponíveis nas consultas existentes. A gravação atualiza o lote, o agregado e o histórico na mesma transação. A migração cria um lote sem validade para cada saldo positivo. Baixas de pedidos anteriores à migração são repostas em um lote sem validade.

As baixas automáticas usam primeiro os lotes vigentes com menor data de validade. Nos empates vale a ordem de entrada. Estoque vencido fica disponível para retirada manual, e o estorno repõe os lotes originais. Os alertas do Estoque e do Hoje usam a data corrente no fuso do negócio, considerando o dia do vencimento e os sete dias seguintes a hoje na janela de alerta.
