# 0070 — Marcação leve de produção sem Estoque

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-509
- **Issue:** #146
- **Decide:** quantidade inteira por produto e dia (não só feito/não feito)

## Contexto

Com Estoque, a ordem diária (ADR 0025 / RF-505/803) grava o produzido e dá baixa nos insumos. Sem Estoque, o quadro só inferia progresso pelo status do pedido. A D91 aprovou marcação leve sem baixa.

## Decisão

1. Modelo `MarcacaoProducao` (`tenantId` + `data` + `produtoId` únicos): `quantidadeProduzida` inteira ≥ 0, `atualizadoPorId` e `updatedAt`; cada gravação gera `AuditLog`.
2. Disponível **somente sem o módulo Estoque**. Com Estoque, a API responde 409 e a UI usa a ordem do dia.
3. Progresso no quadro: **ordem → marcação → pedidos prontos**.
4. Quantidade acima do planejado exige `confirmarAcimaDoPlanejado`; valor inválido preserva o digitado e mostra erro no campo.
5. Controles no quadro de Produção e na seção Produzir do Hoje (Dono, Gerente, Cozinha).

## Consequências

- D59 permanece para quem tem Estoque; a marcação leve não altera baixa nem RF-505/803.
- Desfazer = gravar quantidade 0 (mesmo endpoint).
