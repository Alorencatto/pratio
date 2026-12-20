import { quantidadeConsumidaDaLinha, type MovimentacaoParaCmv } from "@/lib/domain/cmv"
import {
  montarRelatorioDePerdas,
  type MotivoPadraoPerda,
  type RelatorioDePerdas,
} from "@/lib/domain/perda-estoque"

export type MovimentacaoParaPerda = MovimentacaoParaCmv & {
  motivoPadrao: MotivoPadraoPerda | null
}

/** Consolida as movimentações PERDA do período com o mesmo custo unitário do CMV (#200). */
export function montarPerdasDoPeriodo(
  movimentacoes: readonly MovimentacaoParaPerda[],
  nomes: ReadonlyMap<string, string>,
  custosUnitarios: Record<string, string>,
  comprasRecebidasCentavos: number,
): RelatorioDePerdas {
  const linhas = movimentacoes
    .filter((m) => m.tipo === "PERDA" && m.insumoId)
    .map((m) => ({
      insumoId: m.insumoId!,
      nome: nomes.get(m.insumoId!) ?? m.insumoId!,
      quantidade: quantidadeConsumidaDaLinha(m),
      custoUnitarioCentavos: custosUnitarios[m.insumoId!] ?? "0",
      motivoPadrao: m.motivoPadrao,
    }))
    .filter((linha) => Number(linha.quantidade.toString()) > 0)
  return montarRelatorioDePerdas(linhas, comprasRecebidasCentavos)
}
