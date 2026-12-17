# 0094 — Conclusão do dia com lote e divergência de estoque

- **Status:** aceita
- **Data:** 2026-12-17
- **RFs:** RF-505, RF-807, RF-908
- **Issues:** #195, #196

## Contexto

Concluir a ordem de produção criava o lote do produto com validade padrão e código aleatório, sem perguntar validade ou mostrar as etiquetas geradas. Quando o saldo de um insumo era menor que a produção, a conclusão travava com 409: a produção já tinha acontecido, mas o estoque não tinha como registrar o consumo sem ficar negativo.

## Decisão

1. **Lote na conclusão (#195):** o diálogo de concluir o dia (modo foco e ordem do dia) sugere a validade pelos dias de validade do produto e um código legível `OP-AAAAMMDD-N`, em sequência entre os produtos estocáveis produzidos. A conclusão envia validade e código por item; o lote criado guarda exatamente esses valores. Produto que exige validade não conclui sem ela; os demais usam a validade padrão do cadastro.
2. **Etiquetas do dia:** depois de concluir, a tela lista um item por lote criado, com quantidade sugerida igual ao produzido (até 100 por PDF) e os formatos `termica`, `colorida` e `pb`. O botão gera o PDF pelo endpoint de etiqueta já existente com `loteId`.
3. **Etiqueta com fabricação:** quando existe ordem de produção, a etiqueta do lote mostra `Fab` (data da ordem), `Val` (validade do lote) e `Lote` (código do lote), iguais aos do lote.
4. **Divergência de estoque (#196):** ao concluir com saldo insuficiente, o 409 `SALDO_INSUFICIENTE` traz `details` estruturados com cada insumo, necessário, saldo e faltante. A tela oferece baixar só o saldo existente e registrar a diferença como `AJUSTE` com motivo fixo "Saldo não registrado na produção", ou lançar entradas rápidas. As entradas rápidas são aplicadas dentro da transação da conclusão; repetir o mesmo PATCH após confirmação não adiciona saldo novamente.
5. **Sem saldo negativo:** a baixa marca só o saldo existente no insumo e nos lotes (que zera). A diferença vira um `MovimentacaoEstoque` tipo `AJUSTE` com `saldoAnterior = quantidade` e `saldoAtual = 0`, então o CMV real conta o consumo sem alterar o saldo agregado. Cada ajuste gera `AuditLog` (`AJUSTE_DIVERGENCIA_PRODUCAO`).
6. **Precisa de você:** o Hoje de Dono e Gerente lista os ajustes de divergência para conferência, com link para o insumo no Estoque. A Cozinha não recebe esses itens nem qualquer custo.
7. **Compatibilidade:** o corpo de `PATCH /api/v1/producao/ordens/[id]/itens` ganha `registrarDivergencia` (padrão `false`) e `entradasRapidas`. Sem os campos, o 409 continua igual. A transação `Serializable` e os testes existentes de conclusão seguem valendo. Sem mudança de schema.

## Consequências

- `lib/domain/lote-producao.ts` e `lib/domain/divergencia-de-estoque.ts` concentram o cálculo puro e testável.
- Modo foco e ordem do dia compartilham os diálogos de divergência e etiquetas.
- O 409 de saldo insuficiente passa a carregar detalhes; erros de campo seguem no mesmo canal (`errosDeCampo` no cliente).
