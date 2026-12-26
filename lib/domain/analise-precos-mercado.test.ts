import { describe, expect, it } from "vitest"
import { analisarPrecosMercado, type OfertaParaAnalise } from "./analise-precos-mercado"

const oferta = (id: string, nome: string, precoCentavos: number): OfertaParaAnalise => ({ id, nome, precoCentavos, mercado: "Mercado", url: "https://exemplo.com", tamanhoTexto: null, coletadoEm: new Date("2026-12-21T12:00:00Z") })

describe("analisarPrecosMercado", () => {
  it("ordena por preço normalizado e exclui produtos incompatíveis e sem tamanho", () => {
    const resultado = analisarPrecosMercado("farinha de trigo", [oferta("1", "Farinha de trigo 1kg", 800), oferta("2", "Farinha de trigo 5kg", 3000), oferta("3", "Farinha láctea 1kg", 100), oferta("4", "Farinha de trigo", 100)])
    expect(resultado.grupos[0]?.ofertas.map((o) => o.id)).toEqual(["2", "1"])
    expect(resultado.naoComparaveis.map((o) => o.id)).toEqual(["4"])
  })
  it("separa unidades diferentes", () => {
    const resultado = analisarPrecosMercado("leite", [oferta("1", "Leite 1L", 600), oferta("2", "Leite 1 unidade", 500)])
    expect(resultado.grupos).toHaveLength(2)
  })
})
