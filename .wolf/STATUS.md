# Session Status

**Updated:** 2026-12-21
**Focus:** Issue #224 — monitor de preços públicos em Salto/SP.

## Done nesta sessão
- Catálogo global de mercados, ligações por tenant, coleta retomável e cron diário.
- Tela `/compras` em shadcn, menu só para Dono/Gerente, Cozinha redirecionada.
- Comparativo não altera `Insumo` nem `InsumoPrecoHistorico`.
- Coleta por CLI: `pnpm coleta:mercados`, com alimento avulso, `--alimento` e `--lista`.
- Tela filtra por alimento ou lista de compras; “Atualizar seleção” coleta só esses itens.
- Testes: unidade, integração de isolamento e e2e desktop/mobile.

## Next
- Revisão humana do PR da #224.
- Tenda gravou 70 ofertas de farinha nesta coleta; se a página voltar a exigir CEP, o adaptador falha isolado.

## Notes
- ADR 0104 e D116. Branch `feat/issue-224-monitor-precos`. Sem commit nesta sessão.
- `pnpm coleta:mercados farinha` concluiu: Pague Menos 68, São Vicente 58, Tenda 70.
