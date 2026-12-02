# 0017 — E2E fora do gate de entrega e cobrança (S8) adiada

- Status: parcialmente substituída pela [ADR 0034](0034-cobranca-fase-1b-asaas.md) para a cobrança; a regra de E2E fora do gate continua aceita.
- Data: 2026-12-01.
- Contexto:
  - A definição de pronto (seção 22.6) e as issues de fechamento da S6 (#9) e da S7 (#19) exigiam E2E como parte da entrega. Na revisão de 2026-12-01, a suíte `pnpm test:e2e` teve 70 testes passando, 3 falhando e 11 pulados por design. As falhas estão nos próprios testes, não no app:
    - `tests/e2e/clientes-entregas.spec.ts` (S7, desktop e mobile): faz `PUT /api/v1/negocio` com corpo parcial, mas o schema exige o formulário completo (`400 VALIDACAO`).
    - `tests/e2e/pedidos.spec.ts:53` (S4, desktop): fixa "2 de dezembro de 2026" e navega "Próximo mês"; a data deixou de existir no calendário esperado.
  - A S8 (RF-006 e RF-007: planos, trial, assinatura recorrente, webhook e limites) tem gate de validação comercial (seção 22.5.2) e depende das decisões D3 e D4. O dono do produto prefere concentrar o esforço nas funcionalidades do produto.
- Decisão:
  1. **E2E deixa de ser requisito de entrega de funcionalidade.** O dono do produto faz a validação manual dos fluxos. Continuam obrigatórios: testes unitários do domínio, integração e isolamento de tenant, `lint`, `typecheck` e `build`. A suíte Playwright permanece no repositório e pode ser rodada, mas falha nela não bloqueia fechar uma fatia. A S9.5 (#31) segue como item de lançamento e será reavaliada antes do piloto.
  2. **Cobrança (S8) ficou para depois neste momento e foi retomada pela ADR 0034.** O piloto da Fase 1a continua com `AssinaturaSaas.status = CORTESIA`; a Fase 1b agora usa Asaas sandbox e Essencial a R$ 39,90 conforme a decisão posterior.
- Consequências:
  - As issues S6 (#1 a #9) e S7 (#10, #15 a #19) foram fechadas com base nos testes unitários, de integração e de isolamento e nos gates de `lint`, `typecheck`, `build` e Astryx Doctor.
  - Os dois testes E2E com defeito continuam no repositório. Corrigi-los é opcional; a correção sugerida é fazer `GET /api/v1/negocio` e mesclar os campos antes do `PUT`, e calcular a data do calendário a partir de "hoje".
  - Para reverter (voltar a exigir E2E ou retomar a S8), basta substituir esta ADR por uma nova e reabrir as issues.
