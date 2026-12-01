# 0015 — Versão, chave e snapshot da lista de compras (S6.3)

- Status: aceita (detalhamento da ADR 0014; sem mudança de escopo).
- Data: 2026-12-01.
- Contexto: o schema real (`ListaCompras`/`ListaComprasItem`) ainda não tinha os campos de snapshot descritos na ADR 0014 e na seção 9. Faltava também definir o que é "o mesmo período" para abrir a versão mais recente e como numerar as versões.
- Decisão:
  - `ListaCompras` ganha `incluirPendentes`, `versao` (1, 2, 3…) e `pedidosSnapshot` (JSON com ID, número, status, data de entrega e itens de cada pedido considerado).
  - "Mesmo período" = mesmo tenant, `periodoDe`, `periodoAte` **e** `incluirPendentes`: uma lista que contou pendentes é outra lista, não uma versão da que não contou. A versão mais recente é a de maior `versao` nessa chave.
  - Único `(tenantId, periodoDe, periodoAte, incluirPendentes, versao)`: impede só duas versões com o mesmo número (corrida na geração, tratada como 409). Nunca impede nova versão.
  - `ListaComprasItem` ganha `embalagemQtdeSnapshot`, `embalagemPrecoCentavosSnapshot` (exigidos pela ADR 0014) e `nomeSnapshot`, `categoriaSnapshot`, `fornecedorSnapshot` (adição): o texto, o WhatsApp e o PDF continuam estáveis mesmo se o insumo for renomeado. `qtdeEmEstoque` fica sempre 0 na S6.
  - Integridade de tenant no banco: chave composta `(listaId, tenantId)` → `(id, tenantId)` no item. `CHECK`s de valores não negativos e de período coerente.
  - `status` da lista: `RASCUNHO` ao gerar; `EM_ANDAMENTO` quando há ao menos um item comprado; `CONCLUIDA` quando todos estão comprados. Marcar comprado altera só `comprado` do item e esse `status`.
- Migration: `20261201090000_s6_lista_compras_snapshot`, aditiva (colunas novas, índices, FK composta no lugar da simples). Revisada à mão e conferida com `prisma migrate diff`; o diff restante (cinco índices de outras tabelas existentes na migration mas ausentes no schema) é anterior à S6 e não foi tocado.
- Consequências: reverter exige remover as colunas e os índices acima e recriar a FK simples; nenhuma tabela existente é apagada.
