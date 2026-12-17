# Session Status

**Updated:** 2026-12-17
**Focus:** #207 / RF-1307 — investigação e correção parcial, ainda não concluída.

## Em andamento — #207
- Na preparação, `transacaoDaAcao` reserva conexão enquanto `conferirAgendaDoPedido` solicitava outra; `lib/prisma.ts` limita a uma conexão por instância em produção. Isso pode impedir a agenda de avançar até expirar a transação. A correção parcial passa a transação à agenda; o teste unitário valida o encaminhamento, mas não reproduz o incidente em banco.
- Confirmação ainda não é atômica: `concluirCriacaoPedidoStandalone` grava pedido antes de marcar ação executada. Falha entre essas etapas ou confirmações concorrentes podem duplicar pedido. Não considerar a issue concluída; faltam correção, testes com efeitos persistidos e diagnóstico/reprodução controlada do timeout.
- Não testar com pedidos reais. Não foi verificado o banco de produção nem a causa específica do incidente.

## Done
- Design system — fases 0 e 1, ADR 0092 e amostra de Hoje/Produção (sessão 13/12).
- RF-1301/RF-1302 MCP nativo entregue (sessão anterior).
- **#194 (F1):** ficha escalada na gaveta do modo foco, painel do quadro e folha impressa; totais de insumo para a quantidade planejada; tempo e modo de preparo das receitas/sub-receitas (ADR 0093); folha com switch "Incluir preparo" (`?incluirPreparo=true`). Testes de projeção (sem custo à Cozinha), domínio da folha e e2e do fluxo. tsc, eslint e 31 testes verdes.
- **#195 (F2) + #196 (F3):** conclusão do dia com validade/código de lote sugeridos (`OP-AAAAMMDD-N`), etiquetas do dia por lote (PDF térmico/colorido/P&B) e etiqueta de lote com Fab/Val/Lote; divergência de saldo vira AJUSTE com motivo fixo + auditoria, entrada rápida opcional e item em "Precisa de você" (ADR 0094). Testes de domínio, schema, integração e e2e adicionados.
- Correção pós-revisão: entradas rápidas agora entram na mesma transação serializável da conclusão da ordem, evitando dupla entrada em retry. Normalizado o `saldo` do 409 para 3 casas.
- Pre-commit ajustado para executar ESLint e typecheck em série; trechos coesos foram extraídos para manter os arquivos abaixo do limite de `max-lines`.

## Next
- #197–#205 (fases 2–4) e #206 (backlog sem data).
- Pendências antigas: #178, #172, PR #187/#188 sem merge.

## Notes
- Ficha técnica projetada em `lib/services/producao-quadro.ts` agora traz `preparos`; catálogo de produção lê `modoPreparo`/`tempoPreparoMin` sem mudar schema.
- Cozinha nunca recebe custo na ficha; teste garante.
- Integração de ordens: 8 testes verdes com Postgres local. E2E não reexecutado nesta correção.
