import { describe, expect, it } from "vitest"

import { ehMotivoPadraoPerda, montarRelatorioDePerdas, ROTULO_MOTIVO_PERDA } from "./perda-estoque"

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
    expect(relatorio.porMotivo[0]?.rotulo).toBe(ROTULO_MOTIVO_PERDA.SOBRA_DIA)
    expect(relatorio.porItem.map((i) => [i.nome, i.quantidade, i.centavos])).toEqual([
      ["Arroz", 1500, 750],
      ["Frango", 200, 400],
    ])
  })

  it("agrupa perdas sem motivo padronizado e ignora quantidades não positivas", () => {
    const relatorio = montarRelatorioDePerdas(
      [
        { insumoId: "a", nome: "Arroz", quantidade: 100, custoUnitarioCentavos: 1, motivoPadrao: null },
        { insumoId: "a", nome: "Arroz", quantidade: 0, custoUnitarioCentavos: 1, motivoPadrao: "VENCIDO" },
        { insumoId: "b", nome: "Feijão", quantidade: -5, custoUnitarioCentavos: 1, motivoPadrao: "OUTRO" },
      ],
      0,
    )

    expect(relatorio.totalCentavos).toBe(100)
    expect(relatorio.percentualSobreCompras).toBeNull()
    expect(relatorio.porMotivo).toEqual([
      { motivo: "SEM_MOTIVO", rotulo: "Sem motivo padronizado", centavos: 100 },
    ])
  })

  it("reconhece apenas os motivos padronizados", () => {
    expect(ehMotivoPadraoPerda("VENCIDO")).toBe(true)
    expect(ehMotivoPadraoPerda("QUALQUER")).toBe(false)
  })
})
