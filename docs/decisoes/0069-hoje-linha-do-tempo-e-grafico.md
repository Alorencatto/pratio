# 0069 — Linha do tempo e gráfico dos 7 dias no Hoje

- **Status:** aceita
- **Data:** 2026-12-06
- **RFs:** RF-501, RF-603
- **Issue:** #149

## Contexto

Em "Entregas e retiradas" do Hoje a lista não mostrava horário; "Próximos sete dias" era só texto. A agenda `/entregas` (RF-603) já cobre status, bairro e ações do dia.

## Decisão

1. **Não duplicar a agenda:** a linha do tempo no Hoje é visão de leitura ("o que sai e quando"). A agenda `/entregas` continua sendo a tela operacional. O bloco no Hoje mantém o atalho "Agenda de entregas".
2. **Eixo dinâmico:** o eixo usa o mínimo e o máximo das janelas do dia (não 8h–20h fixos). Pedidos sem janela vão para "Sem horário" e nunca somem.
3. **Sobreposição:** cartões sobrepostos usam faixas (linhas) distintas; no celular (≤768 px) a linha do tempo vira lista por horário, sem rolagem horizontal.
4. **Gráfico:** barras de unidades por dia (Recharts, D16) com tabela equivalente para leitor de tela; frase do dia mais cheio. Sem dados: "Sem previsão para os próximos dias".
5. **Papéis:** o servidor já projeta o painel (D50); o Entregador só recebe entregas e, na UI, só a linha do tempo.

## Consequências

- Domínio puro em `lib/domain/hoje-linha-do-tempo.ts` e `lib/domain/hoje-previsao.ts`.
- Sem endpoint novo; reusa `PainelDeHoje.entregas` e `previsaoProducao`.
