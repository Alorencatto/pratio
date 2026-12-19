# 0099 — Rendimento real por receita

- **Status:** aceita
- **Data:** 2026-12-19
- **RFs:** RF-201, RF-204, RF-209, RF-505
- **Issue:** #204

## Contexto

O rendimento e a perda entram no custo e na nutrição, mas a ficha não aprendia com o que a cozinha realmente rendeu. As issues #198 (fornadas), #201 (passos) e #203 (histórico completo) ainda não estão no código. Esta entrega registra o rendimento no modo foco atual e guarda um snapshot mínimo antes de alterar a ficha.

## Decisão

1. **Registro:** ao produzir, o modo foco pede “Rendeu quanto?” por receita e sub-receita do dia, com o esperado ao lado. Cozinha, Dono e Gerente registram. Nenhum campo de custo entra nessa tela.
2. **Média:** os últimos N lotes (padrão 5, configurável) geram a média na escala da ficha. O desvio acima do limiar (padrão 10%, configurável) vira alerta. A ficha nunca muda sozinha.
3. **Aplicar:** Dono ou Gerente confirma “Atualizar ficha”. O rendimento da receita passa a ser a média, o custo por rendimento e o custo/margem dos produtos são recalculados, o cache nutricional é invalidado pelo hash já existente e uma `ReceitaVersao` guarda o snapshot anterior.
4. **Dependências:** sem fornadas (#198), o esperado é a quantidade da receita necessária para o produzido (ou o planejado) do dia. O versionamento completo com tela de histórico continua em #203.

## Consequências

- Tabelas novas: `rendimentos_registrados` e `receita_versoes`.
- Configuração financeira ganha `janelaRendimentoLotes` e `limiteAlertaRendimentoPercent`.
- Cálculo puro em `lib/domain/rendimento-real.ts`.
