import { describe, expect, it } from "vitest"
import { custoDoProduto } from "@/lib/domain/produto"

describe("custo do produto RF-203/RF-204", () => {
  it("separa ingredientes, embalagens e mão de obra", () => {
    expect(custoDoProduto({ itensDeInsumo: [{ tipo: "EMBALAGEM", custoCentavos: 150 }, { tipo: "OUTRO", custoCentavos: 0 }], itensDeReceita: [{ custoCentavos: 78.5 }], tempoPreparoMin: 6, custoHoraMaoDeObraCentavos: 2000, custoIndiretoCentavos: 0 })).toEqual({ custoIngredientes: 78.5, custoEmbalagem: 150, custoMaoDeObra: 200, custoDireto: 428.5, custoIndireto: 0, custoTotal: 428.5 })
  })
})
