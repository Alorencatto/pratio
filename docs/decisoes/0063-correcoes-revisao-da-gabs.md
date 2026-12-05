# ADR 0063 — Correções da revisão Da Gabs (#124)

**Estado** — Aceito  
**Requisito** — [#124](https://github.com/Alorencatto/pratio/issues/124); RF-003, RF-501, RF-508, RF-603, RF-901.

## Decisões

1. **Agenda de entregas.** `statusEntregaDerivado` prioriza `Pedido.status = ENTREGUE`. `transicionarStatus` já sincroniza a linha `Entrega` na mesma transação.
2. **Quantidades exibidas.** `formatarQuantidade` arredonda g/ml/un para cima em inteiros; kg/L usam até duas casas. O cálculo interno permanece em Decimal.
3. **Onboarding.** Concluído com marco `ONBOARDING_CONCLUIDO` **ou** com `Tenant.nome` e `Tenant.endereco` preenchidos. Seeds gravam o marco e um endereço demo. O checklist de ativação deixa de exigir cardápio publicado (vitrine removida, ADR 0059).
4. **Skip link.** Só o do `AppShell`; removido o duplicado do `app/layout.tsx` e o `<main>` aninhado no shell.
5. **Previsão em Hoje.** Uma chamada a `calcularPlanoDoPeriodo` para `hoje+1`…`hoje+7`, fatiada por data em memória.
6. **Financeiro.** O card deixa explícito que o faturamento inclui taxa de entrega (ADR 0028). A diferença vista na revisão (R$ 0,40) é critério de telas, não bug de soma.
7. **Pedido bowl + suco.** R$ 41,80 = preços de venda do seed; R$ 15,18 é custo — sem correção.
