# ADR 0062 — Conferência no recebimento de compras

**Estado** — Aceito  
**Requisito** — RF-808 ([#132](https://github.com/Alorencatto/pratio/issues/132)), relacionado a RF-504, RF-804, RF-806 e RF-807.

O lançamento manual, por nota ou por seleção de itens da lista cria uma compra pendente. A lista fornece a quantidade em embalagens e o custo estimado congelados na versão selecionada. O checklist da lista mantém seu uso de planejamento. Na nota, o cadastro de um insumo novo pode antecipar a identificação e o tamanho da embalagem. O custo dessa compra é registrado na conferência quando a atualização estiver marcada.

O recebimento compara quantidade e valor total por linha, preserva o esperado e exige motivo para cada divergência. A confirmação é única. Uma entrega posterior é outra compra. Somente quantidades positivas geram lote e entrada, com o valor conferido usado no recálculo opcional do custo e nos alertas vigentes. O fechamento, as movimentações, os lotes e os custos são gravados na mesma transação. Compras pendentes podem ser canceladas.

As compras anteriores à migração entram no histórico como recebidas, com os valores já registrados copiados para os campos conferidos. A migração conserva os saldos, lotes e históricos existentes.
