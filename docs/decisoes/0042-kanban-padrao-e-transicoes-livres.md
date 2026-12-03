# 0042 — Kanban padrão e transições livres de status

- Status: aceita
- Data: 2026-12-03
- Relaciona-se a: RF-402, RF-403; seção 10.9; D44; ADR 0012

## Contexto

A listagem de pedidos abria na visão tabela. A máquina de estados (seção 10.9 e ADR 0012) barrava saltos e restrições por tipo de entrega/papel com `409 TRANSICAO_INVALIDA` (“Essa mudança de status não é permitida”), o que atrapalhava o uso diário do kanban.

## Decisão

1. **Visão padrão de `/pedidos`:** kanban (`lista-de-pedidos`); o botão alterna para a lista.
2. **Transições livres** no fluxo `PENDENTE` → … → `ENTREGUE`: qualquer membro autenticado pode ir de qualquer status do fluxo para qualquer outro.
3. **`CANCELADO` continua terminal.** Cancelamento com motivo segue em `POST /cancelar`; não há reabertura de cancelado.
4. **Efeitos colaterais** passam a depender do conjunto de status, não do passo adjacente: estoque de produto pronto baixa ao entrar em `{PRONTO, SAIU_PARA_ENTREGA, ENTREGUE}` e estorna ao sair; entrega sobe/desce de acordo com destino/origem de rota.
5. A barra de “próxima etapa” no detalhe continua sugerindo só o avanço natural (e cancelar); o menu/kanban lista todos os destinos.

## Consequências

- Atualiza a seção 10.9 e D44: a tabela rígida de papéis deixa de restringir mudanças de status.
- ADR 0012 permanece válida para o histórico de retrocesso e auditoria `REABRIR`; deixa de limitar quais saltos existem.
- Testes: `lib/domain/status-pedido.test.ts`, `tests/integracao/pedidos.test.ts`, `tests/e2e/pedidos.spec.ts`.
