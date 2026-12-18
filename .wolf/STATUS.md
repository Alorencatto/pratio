# Session Status

**Updated:** 2026-12-18
**Focus:** #207 / RF-1307 — correção de timeout na preparação MCP e confirmação idempotente.

## Em andamento — #207
- Causa-raiz: pool `max: 1` em produção + `conferirAgendaDoPedido` fora do `tx` de `prepararAcao` → P2028 (~5s). Correção: agenda reusa o `tx`.
- Confirmação: `chaveIdempotencia=assistente:acao:{id}` + update condicional; testes de repetição/concorrência e papéis.
- Observabilidade: `TRANSACAO_EXPIRADA` + diagnóstico sem segredos.
- Verificação pendente neste turno: lint, typecheck, test:unit, test:isolamento, build; abrir PR sem merge.

## Done
- Design system — fases 0 e 1, ADR 0092 e amostra de Hoje/Produção (sessão 13/12).
- RF-1301/RF-1302 MCP nativo entregue (sessão anterior).
- **#194–#196** produção/etiquetas (sessões anteriores).

## Next
- #197–#205 (fases 2–4) e #206 (backlog sem data).
- Pendências antigas: #178, #172.

## Notes
- Não testar preparação/confirmação em produção.
- Banco de produção não foi consultado (limitação explícita da issue).
