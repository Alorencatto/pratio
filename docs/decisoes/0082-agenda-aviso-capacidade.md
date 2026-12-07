# 0082 — Agenda mensal com aviso de capacidade

- **Status:** aceita (decisões confirmadas na #173)
- **Data:** 2026-12-07
- **Escopo:** RF-416; issue [#173](https://github.com/Alorencatto/pratio/issues/173). Revisita RF-304 após a remoção da vitrine ([ADR 0059](0059-remocao-da-vitrine-publica.md)).

## Contexto

Sem a vitrine, a capacidade só era conferida na geração de recorrências. O pedido manual não avisava prazo, dia fechado nem teto do dia. A doceira e quem trabalha por encomenda precisam ver o mês, marcar folga e decidir se aceitam o pedido extra.

## Decisão

1. **Capacidade (D1):** `capacidadePedidosDia` e `capacidadeUnidadesDia` são opcionais e independentes. Por categoria fica fora.
2. **Excesso no pedido manual (D2):** aviso com confirmação. O salvamento exige `aceitarAvisos: true` e grava `PedidoEvento` `CAPACIDADE`. Não há bloqueio rígido.
3. **Dia bloqueado (D3):** o pedido manual avisa e pede confirmação. A recorrência nunca gera em dia bloqueado e registra `NAO_GERADO`.
4. **Funcionamento (D4):** dias da semana fixos em `Tenant.diasFuncionamento` mais `BloqueioAgenda` pontual.
5. **`CapacidadeDia`:** fora desta entrega; sobrescrita de uma data fica para issue filha.
6. **Recorrência:** além de dia fechado/bloqueado, a geração não cria pedido que estoure o teto de pedidos ou de unidades do dia. A capacidade diária do produto continua omitindo só o item (RF-411).
7. **Papéis:** Dono, Gerente, Atendente e Cozinha veem a agenda; Cozinha sem faturamento; Entregador recebe 403. Dono e Gerente editam funcionamento e bloqueios.

## Consequências

- `BloqueioAgenda` entra em `MODELOS_COM_TENANT`. Intervalos sem sobreposição são regra de serviço.
- A conferência pura fica em `lib/domain/agenda.ts`. Datas civis usam `ISODateString` e o fuso do tenant só no prazo.
- A ocupação “quase cheio” começa em 80% de um teto configurado. Sem teto, o dia aberto permanece `LIVRE` quanto à capacidade total.
