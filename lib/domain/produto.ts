export type TipoInsumoProduto = "INGREDIENTE" | "EMBALAGEM" | "OUTRO"

export function custoDoProduto(entrada: {
  itensDeInsumo: { tipo: TipoInsumoProduto; custoCentavos: number }[]
  itensDeReceita: { custoCentavos: number }[]
  tempoPreparoMin: number | null
  custoHoraMaoDeObraCentavos: number
  custoIndiretoCentavos: number
}) {
  const custoIngredientes = entrada.itensDeInsumo.filter((item) => item.tipo !== "EMBALAGEM").reduce((soma, item) => soma + item.custoCentavos, 0) + entrada.itensDeReceita.reduce((soma, item) => soma + item.custoCentavos, 0)
  const custoEmbalagem = entrada.itensDeInsumo.filter((item) => item.tipo === "EMBALAGEM").reduce((soma, item) => soma + item.custoCentavos, 0)
  const custoMaoDeObra = ((entrada.tempoPreparoMin ?? 0) / 60) * entrada.custoHoraMaoDeObraCentavos
  const custoDireto = custoIngredientes + custoEmbalagem + custoMaoDeObra
  return {
    custoIngredientes,
    custoEmbalagem,
    custoMaoDeObra,
    custoDireto,
    custoIndireto: entrada.custoIndiretoCentavos,
    custoTotal: custoDireto + entrada.custoIndiretoCentavos,
  }
}
