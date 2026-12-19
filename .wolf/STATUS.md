# Session Status

**Updated:** 2026-12-18
**Focus:** #207 / RF-1307 — concluído na PR #211 (sem merge).

## Done nesta sessão
- Causa-raiz: pool `max: 1` + agenda fora do `tx` → P2028 (~5s). Correção: agenda reusa o `tx`.
- Confirmação idempotente (`chaveIdempotencia=assistente:acao:{id}`) + papéis/isolamento cobertos.
- Observabilidade: `TRANSACAO_EXPIRADA` sem vazamento.
- Checks locais: lint, typecheck, test:unit (1347), build OK; testes MCP de integração OK.
- PR: https://github.com/Alorencatto/pratio/pull/211 — preview Vercel **Ready**. Workflow `CI` do GitHub Actions está `disabled_manually` no repo.

## Next
- Revisão humana / merge da #211.
- #197–#205 e backlog.

## Notes
- Não testar preparação/confirmação em produção.
- 6 falhas pré-existentes em `test:isolamento` (agenda, detalhe-negocio, ia-isolamento, recalculo-nutricional) também na `main`.
