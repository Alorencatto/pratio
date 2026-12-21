# Session Status

**Updated:** 2026-12-21
**Focus:** Marcas no comparativo de `/compras` (#227).

## Done nesta sessão
- Domínio puro `lib/domain/comparativo-marcas-mercado.ts` monta uma linha por produto encontrado (agrupado por nome normalizado e tamanho na unidade base), filtra por `marca` sem diferenciar maiúsculas/acentos e devolve lista vazia quando não há oferta compatível (ADR 0107, D119).
- `tipo-produto-mercado.ts` exclui trigo para quibe de `FARINHA_TRIGO`, preservando as regras da #225.
- `GET /api/v1/compras/comparativo` e `listarComparativoDeMercado` aceitam `marca`, mantêm a ligação confirmada identificada ao lado das sugestões, deixam vazio o mercado sem aquele produto e ordenam os alimentos pela maior economia visível em **Onde economizo mais**.
- `PainelCompras` e `TabelaComparativo` exibem o campo **Marca** ao lado de **Alimento** na aba Comparativo, o nome completo do produto e o insumo em cada linha, sem gravar `Insumo` nem `InsumoPrecoHistorico`.

## Next
- Validar visualmente `/compras` com dados coletados e abrir PR da branch `227-2`.

## Notes
- Custo do insumo e ligações salvas permanecem intactos ao usar o filtro **Marca**.
