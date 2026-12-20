# 0103 — Perdas com motivo padronizado e relatório de desperdício

- **Status:** aceita
- **Data:** 2026-12-20
- **RFs:** RF-801, RF-802, RF-908
- **Issue:** #200

## Contexto

O movimento `PERDA` já existia e a baixa de lote vencido o utilizava, mas o motivo era texto livre. Não havia atalho na bancada de produção e nenhuma consolidação de quanto se perdia, por motivo ou por item; a perda ficava embutida no CMV real.

## Decisão

1. `MovimentacaoEstoque` ganha a coluna nullable `motivoPadrao` (`MotivoPadraoPerda`) em migração aditiva. O texto livre em `motivo` é preservado e continua aceito.
2. Motivos padronizados: `ERRO_PREPARO` (erro de preparo), `SOBRA_DIA` (sobra do dia), `VENCIDO` (vencido), `ARMAZENAMENTO` (armazenamento) e `OUTRO` (outro). A API exige `motivoPadrao` quando `tipo = PERDA`; quando o atalho não tem detalhe, grava o rótulo padrão em `motivo`.
3. O botão **Registrar perda** aparece no modo foco (cartões), na seção Produzir do Hoje e na página do item. O diálogo envia apenas quantidade, item, tipo e motivo — sem custos — e a baixa continua seguindo a alocação FEFO dos lotes. No modo foco o fluxo exige no máximo três toques (abrir, quantidade e confirmar com motivo inicial).
4. O relatório **Perdas do período** acompanha o CMV: valor = quantidade × custo unitário usado no CMV do período, agrupado por motivo e por item, com percentual sobre as compras recebidas. O total é calculado das mesmas movimentações `PERDA` do período, então fecha com `causas.perdasCentavos`.
5. A Cozinha registra perda sem receber campos de custo na resposta nem enviar custo no payload, e o histórico não expõe custos.

## Consequências

- Migração aditiva `20261220120000_motivo_padrao_perda`, sem backfill obrigatório; perdas antigas aparecem como "Sem motivo padronizado".
- O relatório de perdas fica disponível somente quando o CMV real está disponível (módulo Estoque ativo e papel com custo).
- Libera o custo realizado por ordem (#205), que depende da consolidação de perdas.
