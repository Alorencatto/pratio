# 0078 — Produto personalizado por cliente

- **Status:** aceita (recomendação da #167)
- **Data:** 2026-12-06
- **RFs:** RF-203 (revisão), RF-701, RF-401, RF-301
- **Issues:** #167

## Contexto

Produtores cadastam itens só de um cliente (bolo da Maria, marmita sem cebola do João) misturando o nome do cliente no título ou duplicando produtos genéricos. Faltava vínculo opcional e filtro na lista.

## Decisão

1. **D1 B:** unicidade de nome por escopo — genéricos únicos em `(tenantId, nome)`; personalizados únicos em `(tenantId, clienteId, nome)` via índices parciais no Postgres.
2. **D2 A:** filtro por busca de cliente + opção “Sem cliente”.
3. **D3 A:** coluna Cliente visível a todos (só o nome); filtro só para `PAPEIS_DE_CLIENTES`.
4. **D4 A:** personalizado só no pedido do mesmo cliente (`PRODUTO_DE_OUTRO_CLIENTE`); fora do cardápio (`PRODUTO_PERSONALIZADO`). Vitrine pública já removida (ADR 0059).
5. **D5 A:** anonimização limpa `clienteId` dos produtos, mantém o cadastro e audita `DESVINCULAR_PRODUTOS`.
6. Duplicar produto **mantém** o `clienteId`.

## Consequências

- Migração remove `@@unique([tenantId, nome])` e cria os índices parciais.
- Sem preço por cliente, variações ou catálogo por cliente nesta entrega.
