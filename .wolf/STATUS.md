---
description: session handoff, regenerate with /handoff when a quest finishes
budget_tokens: 1000
---
# STATUS — pratio

> Last updated: 2026-12-05

## Em andamento

- **#144 (RF-502/503/504):** Produção sem ruído — branch `feat/rf-502-producao-sem-ruido`. Faltantes primeiro, cobertos em Collapsible, tabela agrupada, atalhos Hoje/Amanhã/Esta semana, cabeçalho curto, `contentWidth="100%"` (causa: 1120 centrava no shell), painel de compras sticky ≥1024 px. Docs ADR 0067 **não** repetidos (ficam no stash da #143). Unitários `producao-compras` 4/4; eslint/tsc ok.

- **#143 (RF-501):** stash `wip #143 Hoje hierarquia` na branch `feat/rf-501-hoje-hierarquia` (inclui ADR 0067 e RF-509–512). Restaurar com `git stash pop` nessa branch.

## Próximo

- Validar Produção com seed Da Gabs; prints; PR #144; depois retomar #143 (stash) e PR.
