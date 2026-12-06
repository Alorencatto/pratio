# 0078 — Produto personalizado por cliente (vínculo opcional)

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-203 (revisão), RF-401, RF-701
- **Issue:** #167

## Contexto

Todo produto era genérico. Para bolo da Maria, marmita sem cebola do João ou kit de uma empresa, o produtor codificava o cliente no nome, duplicava o produto ou criava itens indistinguíveis na lista. Não havia como responder “quais produtos são deste cliente?” nem “quais são genéricos?”.

## Decisão

1. **D1 B — nome único por escopo.** `Produto.clienteId String?` opcional. Genéricos continuam únicos por `(tenantId, nome)`; personalizados são únicos por `(tenantId, clienteId, nome)`. Como o Prisma não expressa índice parcial, a migração cria dois índices únicos parciais no Postgres e remove o `@@unique([tenantId, nome])`. O service valida o mesmo escopo antes de gravar.
2. **D2 A — filtro por busca.** A lista de produtos filtra por cliente com busca por nome/telefone (`Typeahead`) e a opção “Sem cliente”, em vez de um `Selector` com todos os clientes. A busca reutiliza `components/comuns/seletor-de-cliente.tsx`.
3. **D3 A — coluna para todos, filtro restrito.** A coluna “Cliente” aparece para todos os papéis (Cozinha já vê o nome do cliente em pedidos). Só `PAPEIS_DE_CLIENTES` (`DONO`, `GERENTE`, `ATENDENTE`) vê o filtro.
4. **D4 A — guardrails de uso.** Produto com `clienteId` só entra no pedido do mesmo cliente: a API recusa com 422 `PRODUTO_DE_OUTRO_CLIENTE` na criação e na edição. Ao montar cardápio, produtos personalizados não aparecem nas opções e são recusados com 422 `PRODUTO_PERSONALIZADO`. A vitrine pública foi removida pela [ADR 0059](0059-remocao-da-vitrine-publica.md), então o critério de vitrine fica sem tela.
5. **D5 A — anonimização preserva o produto.** Dentro da transação de `anonimizarCliente`, os produtos do cliente perdem `clienteId`, continuam existindo e cada desvínculo gera auditoria `DESVINCULAR_CLIENTE_ANONIMIZADO`. O nome livre do produto não é renomeado automaticamente.
6. **Duplicação mantém o cliente.** `duplicarProduto` copia `clienteId`; o formulário permite trocar ou limpar antes de salvar. `recalcularProduto` não mexe no vínculo.

## Consequências

- `Produto` ganha relação opcional com `Cliente` (`onDelete: SetNull`) e índice `(tenantId, clienteId)`.
- `gravarProduto` valida que o cliente existe no tenant e recusa cliente inativo em associação nova; editar um produto que já tinha um cliente inativo continua permitido.
- `listarProdutos` e `obterProduto` devolvem `clienteId` e o nome do cliente; a lista passa a usar `LIMITE_PADRAO_LISTA` (15), conforme [ADR 0050](0050-receitas-como-padrao-do-backoffice.md).
- A lista mostra estado vazio específico para “Nenhum produto para este cliente” e “Nenhum produto sem cliente”.
- Reverter exige remover o vínculo, os índices parciais e os guardrails de pedido/cardápio em conjunto; manter só parte deixa produtos personalizados vendáveis para qualquer cliente.
