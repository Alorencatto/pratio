import type { RespostaOCRIA } from "@/lib/integrations/ia/contratos"

export const LIMITE_FOTO_ROTULO = 5 * 1024 * 1024

export function normalizarRotulo(proposta: RespostaOCRIA) {
  for (const porcao of [proposta.por100g, proposta.porPorcao]) {
    const quantidade = porcao?.porcaoQuantidade
    if (!porcao || !quantidade) continue
    const unidade = porcao.porcaoUnidade?.trim().toUpperCase()
    if (unidade !== "G" && unidade !== "ML") continue
    const valores = {
      calorias: porcao.energiaKcal,
      carboidratos: porcao.carboidratosG,
      acucares_totais: porcao.acucaresTotaisG,
      acucares_adicionados: porcao.acucaresAdicionadosG,
      proteinas: porcao.proteinasG,
      gorduras: porcao.gordurasTotaisG,
      gorduras_saturadas: porcao.gordurasSaturadasG,
      gorduras_trans: porcao.gordurasTransG,
      fibras: porcao.fibraAlimentarG,
      sodio: porcao.sodioMg,
    }
    const nutrientes = Object.entries(valores).flatMap(([chave, valor]) => {
      if (valor === null) return []
      const por100 = valor * (100 / quantidade)
      return Number.isFinite(por100) && por100 < 100_000_000 ? [[chave, por100.toFixed(6)] as const] : []
    })
    if (nutrientes.length) return { unidade, nutrientes: new Map(nutrientes) } as const
  }
  return null
}
