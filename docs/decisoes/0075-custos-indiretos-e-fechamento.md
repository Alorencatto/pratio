# 0075 — Custos indiretos com vigência e fechamento do período

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-207, RF-906
- **Issue:** #165

## Contexto

O rateio de precificação (RF-207) usava um valor mensal único sem histórico. O painel financeiro (RF-901/902) já mostrava margem pelo custo snapshot do pedido, mas esse snapshot misturava direto e indireto, e o fechamento do período (proposta #111, redefinida em #165) precisava de resultado sem dupla contagem.

## Decisão

1. CRUD de custos indiretos em `/financeiro/custos-indiretos` (Dono/Gerente, módulo FINANCEIRO). Configurações só aponta para a nova rota.
2. `CategoriaCustoIndireto` ampliada; valores em `CustoIndiretoValor` com vigência mensal (`vigenteDesde` no 1º dia; `vigenteAte` ao encerrar). Soft delete (desativar).
3. Precificação rateia a soma dos valores **vigentes no mês corrente**. Pedidos gravam `custoDireto*` e `custoIndireto*` separados; `custoTotal*` permanece a soma.
4. Fechamento do período (RF-906): receita líquida − custo direto dos pedidos − custos indiretos rateados por competência no intervalo. Indiretos do snapshot do pedido não entram de novo.

## Consequências

- Atualiza a ADR 0022 (CRUD sai de Configurações; vigência e categorias).
- Migração backfill: pedidos/produtos antigos com `custoDireto* = custoTotal*` e `custoIndireto* = 0`.
- Domínio puro em `lib/domain/fechamento.ts`.
