# 0058 — Alertas de alta no custo dos insumos

- O limite de alerta pertence à configuração financeira de cada negócio e começa em 10%. Uma alta precisa exceder o limite para gerar alerta.
- O alerta é persistido na mesma transação da alteração de custo e do recálculo em cascata. Ele guarda o resumo da operação para que a margem exibida continue explicando os valores daquele momento (incluindo `precoAtualCentavos`, `precoSugeridoCentavos` e `precoManual` por produto).
- Dono e gerente consultam alertas pendentes na tela Hoje e podem dispensá-los. A dispensa é idempotente.
- **Aplicar preço sugerido a partir do alerta:** ação explícita por produto, com confirmação. O valor aplicado é o recalculado na hora (`POST /api/v1/produtos/[id]/recalcular` com `aplicarPrecoSugerido: true`), não o snapshot do alerta. Preço manual mostra aviso antes de aplicar. O alerta não some ao aplicar; o usuário dispensa.
- O preço sugerido usa as regras existentes de preço, margem, taxa, imposto e arredondamento.

Issue #123; RF-106, RF-205, RF-206 e RF-214.
