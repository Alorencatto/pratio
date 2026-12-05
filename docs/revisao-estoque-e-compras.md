# Revisão de estoque e compras (RF-801, RF-802 e RF-804)

## Cobertura

| Fluxo | Comportamento revisado |
| --- | --- |
| Acesso | Estoque precisa estar ativo. Dono, Gerente e Cozinha operam estoque manual. Compras e seus valores ficam restritos a Dono e Gerente. |
| Saldo | Ajuste recebe a contagem final. Entrada soma, saída e perda subtraem. A API bloqueia saldo negativo e exige números inteiros para insumos em un. |
| Histórico | Movimentação guarda autor, motivo, quantidade e saldos anterior e posterior. A lista marca alerta quando saldo é menor que o mínimo. |
| Compra | Fornecedor é opcional e deve pertencer ao negócio. Insumos devem estar ativos, pertencer ao negócio e usar a unidade cadastrada. O lançamento grava os valores esperados. A confirmação grava os valores conferidos, encerra a compra e aplica entradas, lotes, preços opcionais e auditoria em uma transação. |
| Preço | Por item, a atualização é opcional e vem desligada. Quando ligada, o custo unitário vem do lote recebido. A embalagem mantém seu tamanho e recebe um preço equivalente. O histórico registra origem COMPRA, e a cascata atualiza custos e preços sugeridos. |
| Reenvio | Repetir o UUID com os mesmos dados retorna a compra já registrada. Usar o mesmo UUID com dados diferentes retorna conflito. |

## Pontos para o piloto

1. **Referência de embalagem corrigida.** Comprar 10 kg por R$ 100 em pacotes cadastrados de 1 kg dá entrada de 10 kg e atualiza o preço equivalente para R$ 10 por pacote. A lista ainda arredonda usando 1 kg. Se uma compra anterior alterou o tamanho cadastrado, confira a embalagem no detalhe do insumo.
2. **Compras lançadas depois da data de recebimento.** A data da compra é informativa para o histórico. O estoque muda na confirmação e um lançamento retroativo com atualização marcada pode substituir uma referência mais nova. Validar se o produtor precisa de uma regra de precedência por data.
3. **Confirmação sem resposta.** A tela mantém o identificador enquanto o formulário está aberto. Fechar o painel ou recarregar perde esse identificador. Se houve falha de rede após enviar, consulte o histórico antes de lançar outra vez.
4. **Correção de compra confirmada.** A versão atual tem consulta e registro de compra. Um ajuste manual corrige o saldo físico, mas não estorna a compra nem seus efeitos no histórico de preços. A reversão precisa de um fluxo próprio se virar requisito do piloto.

Para regras e operação, veja o [manual de M8](manual-de-modulos.md#m8--estoque-e-compras-registradas) e os [ADRs 0023](decisoes/0023-estoque-manual-de-insumos.md) e [0024](decisoes/0024-compras-registradas.md).

## Contrato de integração

- `GET /api/v1/estoque/insumos` aceita busca e cursor. `PATCH` recebe `insumoId` e `minimo`. Quantidades são strings decimais com ponto na API.
- `GET /api/v1/estoque/movimentacoes` exige `insumoId` e aceita cursor. `POST` recebe `insumoId`, `tipo`, `quantidade` e `motivo`. Para `AJUSTE`, quantidade é o saldo final contado.
- `GET /api/v1/compras` aceita cursor. `POST` recebe `id` (UUID do lançamento), `data` (AAAA-MM-DD), `fornecedorId` (ou nulo), `observacoes` e itens. Cada item tem `insumoId`, `unidadeBase`, `quantidade`, `precoTotalCentavos` e `atualizaCusto`. Uma compra nova responde 201 e um reenvio idêntico responde 200.


- `GET /api/v1/compras/{id}` devolve a situação e os valores esperados e conferidos. `POST /api/v1/compras/{id}/recebimento` recebe `itens` com `insumoId`, `quantidadeRecebida`, `precoRecebidoCentavos`, `motivoDivergencia` e, quando aplicável, validade e código do lote. `POST /api/v1/compras/{id}/cancelamento` encerra uma compra pendente sem entrada. [ADR 0062](decisoes/0062-conferencia-no-recebimento-de-compras.md)
