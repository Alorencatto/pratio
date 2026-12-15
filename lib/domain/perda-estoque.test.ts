import { describe, expect, it } from "vitest"

import { montarRelatorioDePerdas, ROTULO_MOTIVO_PERDA } from "./perda-estoque"

describe("montarRelatorioDePerdas (#200)", () => {
  it("soma valor perdido por motivo e por item e calcula % sobre compras", () => {
    const relatorio = montarRelatorioDePerdas(
      [
        { insumoId: "a", nome: "Arroz", quantidade: 1000, custoUnitarioCentavos: 0.5, motivoPadrao: "SOBRA_DIA" },
        { insumoId: "a", nome: "Arroz", quantidade: 500, custoUnitarioCentavos: 0.5, motivoPadrao: "VENCIDO" },
        { insumoId: "b", nome: "Frango", quantidade: 200, custoUnitarioCentavos: 2, motivoPadrao: "ERRO_PREPARO" },
      ],
      10_000,
    )

    // 1000*0.5 + 500*0.5 + 200*2 = 500 + 250 + 400 = 1150
    expect(relatorio.totalCentavos).toBe(1150)
    expect(relatorio.percentualSobreCompras).toBe("11,5%")
    expect(relatorio.porMotivo.map((m) => [m.motivo, m.centavos])).toEqual([
      ["SOBRA_DIA", 500],
      ["ERRO_PREPARO", 400],
      ["VENCIDO", 250],
    ])
    expect(relatorio.porItem).toEqual([
      { insumoId: "a", nome: "Arroz", quantidade: 1500, centavos: 750 },
      { insumoId: "b", nome: "Frango", quantidade: 200, centavos: 400 },
    ])
    expect(ROTULO_MOTIVO_PERDA.SOBRA_DIA).toBe("Sobra do dia")
  })

  it("sem compras não calcula percentual", () => {
    const relatorio = montarRelatorioDePerdas(
      [{ insumoId: "a", nome: "Arroz", quantidade: 10, custoUnitarioCentavos: 100, motivoPadrao: null }],
      0,
    )
    expect(relatorio.totalCentavos).toBe(1000)
    expect(relatorio.percentualSobreCompras).toBeNull()
    expect(relatorio.porMotivo[0]?.motivo).toBe("SEM_MOTIVO")
  })
})
