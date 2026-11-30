# 0012. Retrocesso de status do pedido e menu lateral colapsável

Status: aceita. Relaciona-se a RF-402, RF-403 e à seção 21 (shell).

## Contexto
O produtor errava um clique e não conseguia desfazer: a máquina de estados só avançava. Também pediu um menu lateral que possa ser recolhido para ganhar espaço.

## Decisão
1. **Retrocesso de um passo** (`lib/domain/status-pedido.ts`, `RETROCESSOS`): CONFIRMADO→PENDENTE, EM_PRODUCAO→CONFIRMADO, PRONTO→EM_PRODUCAO, SAIU_PARA_ENTREGA→PRONTO. Os mesmos papéis que fazem o avanço correspondente (com o ENTREGADOR podendo desfazer a saída).
2. **Reabertura de ENTREGUE** só pelo DONO (seção 10.9: "correção exige reabertura auditada pelo Dono"): ENTREGUE→PRONTO (retirada) ou →SAIU_PARA_ENTREGA (entrega), com auditoria `REABRIR`.
3. **CANCELADO continua terminal.** Para refazer, duplicar o pedido (RF-408).
4. SAIU_PARA_ENTREGA→PRONTO devolve a entrega para AGUARDANDO; reabrir ENTREGUE limpa `entregueEm`. O evento do histórico registra "Status revertido".
5. UI: itens "Voltar para …" no menu do card (kanban desktop e abas), arrasto para a coluna anterior e botão "Voltar para …" no detalhe do pedido.
6. **Menu lateral**: `SideNav` do Astryx com `collapsible`, ícones (`lucide-react` 1.84.0, já usado como dependência transitiva e previsto na seção 21) para o modo recolhido, e preferência persistida em cookie `pratio_menu_recolhido` lido no servidor (sem piscar na carga).

## Consequências
- Nova dependência direta: `lucide-react`.
- Testes: unitários da máquina de estados, integração (`tests/integracao/pedidos.test.ts`) e E2E (`pedidos.spec.ts`, `menu-lateral.spec.ts`).
