# 0073 — Ordens de produção do período de uma vez

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-510
- **Issue:** #147
- **Decide:** botão "Gerar ordens da semana" cria uma ordem diária por dia com plano (opção B), não uma ordem semanal única

## Contexto

A ordem continua sendo uma por dia (D59 / ADR 0025). Quem planeja vários dias de uma vez repetia o gesto. A D92 havia adiado o RF-510; a implementação antecipa a opção B na Fase 2.

## Decisão

1. `POST /api/v1/producao/ordens/lote` com período de no máximo 7 dias, só com Estoque e papéis Dono/Gerente/Cozinha.
2. Para cada dia: se já existe ordem, conta como "já existia"; se não há produtos planejados, "sem produção"; senão cria com o mesmo congelamento da ADR 0025.
3. Falha em um dia (ficha incompleta etc.) não desfaz as demais; o resumo lista a data e o motivo.
4. A ação aparece na Produção quando o período tem mais de um dia e ≤ 7 dias.

## Consequências

- D59 e RF-505/803 permanecem iguais por ordem diária.
- D92 deixa de estar "adiada" e aponta para esta ADR.
