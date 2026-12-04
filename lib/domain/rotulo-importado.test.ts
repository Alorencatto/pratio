import { expect, it } from "vitest"
import { normalizarRotulo } from "./rotulo-importado"

const ilegivel = {
  porcaoQuantidade: 100, porcaoUnidade: "ml", energiaKcal: null, carboidratosG: null,
  acucaresTotaisG: null, acucaresAdicionadosG: null, proteinasG: null, gordurasTotaisG: null,
  gordurasSaturadasG: null, gordurasTransG: null, fibraAlimentarG: null, sodioMg: null,
}

it("normaliza a porção por 100 ml, preservando zeros explícitos e omitindo valores ilegíveis", () => {
  const resultado = normalizarRotulo({
    por100g: ilegivel,
    porPorcao: { ...ilegivel, porcaoQuantidade: 25, energiaKcal: 12, gordurasTransG: 0 },
    confiancaPorCampo: {}, avisoEstimativa: true,
  })

  expect(resultado).toEqual({
    unidade: "ML", nutrientes: new Map([["calorias", "48.000000"], ["gorduras_trans", "0.000000"]]),
  })
})

it("rejeita uma tabela completamente ilegível", () => {
  expect(normalizarRotulo({
    por100g: ilegivel, porPorcao: null, confiancaPorCampo: {}, avisoEstimativa: true,
  })).toBeNull()
})
