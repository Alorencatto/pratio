# Session Status

**Updated:** 2026-12-15
**Focus:** #205 custo/margem realizados por ordem e produto.

## Done
- **#196–#199:** divergência, onboarding estoque, preparo por receita, compras por fornecedor.
- **#200:** `motivoPadrao` em MovimentacaoEstoque; diálogo/atalhos de perda; relatório de perdas no CMV.
- **#204 (parcial):** `RendimentoRegistrado`, captura no modo foco, aviso + Atualizar ficha na receita. Sem #203 (versão) e sem #201 (passo a passo).
- **#205:** domínio `custo-realizado` (lote/cadastro + causas); serviço; CMV com porProduto/fechaComCmvReal; lista de produtos com margem planejada/realizada (30 dias). Cozinha segue sem custo (`podeVerCusto`).

## Next
- Rodar migrações locais `20261215120000_*` e `20261215121000_*`.
- Abrir PR #194–#205 (ou fatiar).
- Completar #203 antes de versionar o “Atualizar ficha”.

## Notes
- #204: `shortcut` sobrescreve rendimento sem ReceitaVersao.
- #205: CMV real continua no c_i (ADR 0091); margem realizada por produto usa custo do lote. Fechamento ±1¢ = ordens+residual no mesmo c_i.
- Review pré-main: `RendimentoRegistrado` em MODELOS_COM_TENANT; esperado = `rendimentoFicha`; selo CMV separa lote vs c_i; valida `ordemProducaoId`.
- `npx vitest run --project unit …`; `npx prisma generate`.
