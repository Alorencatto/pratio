import { expect, it } from "vitest"
import { calcularBaixasDaProducao } from "./consumo-da-producao"

it("RF-803 soma o consumo de todos os produtos antes de arredondar e ignora produção zero", () => {
  const insumos = [
    { insumoId: "ovo", quantidade: "0.4", unidade: "UN" },
    { insumoId: "farinha", quantidade: "1.0004", unidade: "G" },
  ] as const
  const baixas = calcularBaixasDaProducao([
    { produzida: 1, insumos: [...insumos] },
    { produzida: 1, insumos: [...insumos] },
    { produzida: 0, insumos: [{ insumoId: "caixa", quantidade: "1", unidade: "UN" }] },
  ])
  expect(baixas.map(({ insumoId, baixa }) => [insumoId, baixa.toString()])).toEqual([["ovo", "1"], ["farinha", "2.001"]])
})
