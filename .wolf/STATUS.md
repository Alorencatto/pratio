---
description: session handoff, regenerate with /handoff when a quest finishes
budget_tokens: 1000
---
# STATUS — pratio

> Last updated: 2026-11-30

## Done

- S0-S3 implementadas. Base da S4: branch `feat/s4-pedidos`, oito commits iniciais da S4 já registrados.
- S4 (RF-401–406, RF-408–410, RF-412 e RF-701 parcial): domínio, migração de integridade, cliente mínimo, APIs isoladas por tenant, permissões D44/D45, lista/kanban, formulários, detalhe, pagamentos/estornos, descontos, recibo PDF e WhatsApp assistido. E9 registrada; ADR 0010, seção 19 e rastreabilidade atualizados.
- Validação atual: lint, typecheck, 624 testes unitários/integração, build e doctor Astryx (27 pass, 1 aviso preexistente de CSS global). E2E da S4: 6/6 em desktop e mobile.
- Última suíte E2E completa: 42/46 passaram; quatro falhas observadas foram um cenário S4 de duplicação (corrigido e aprovado isoladamente), dois testes RF-003 de onboarding (desktop/mobile) e um cadastro RF-101 de insumo (desktop). Reexecutar a suíte completa depois de investigar os cenários antigos.
- Alterações locais anteriores ao escopo, guardadas em `git stash` com mensagem `pre-s4 tema pratio e contexto anterior`; manter separadas dos commits da S4.

## Next

- Investigar falhas nos testes existentes de onboarding e insumos; depois avaliar reaplicar o stash de tema preservado.
- Fase seguinte: S5 (cardápio e vitrine), RF-301–305 e RF-307/RF-310.

## Useful commands

```bash
docker compose up -d
pnpm lint && pnpm typecheck && pnpm test
pnpm build && pnpm test:e2e
pnpm db:seed   # admin@/ana@/bruno@pratio.local, senha pratio-dev-123
```
