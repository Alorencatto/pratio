import { describe, expect, it } from "vitest"

import { custoPorUnidadeDeVenda, estimarCustoDaReceita, rendimentoLegivel } from "./custo-da-receita"

const farinha = { id: "f", unidadeBase: "G" as const, custoPorUnidadeBaseCentavos: 0.7, fatorCorrecao: 1 }
const morango = { id: "m", unidadeBase: "G" as const, custoPorUnidadeBaseCentavos: 4, fatorCorrecao: 1.25 }
const massa = { id: "s", rendimentoUnidade: "G" as const, custoPorRendimentoCentavos: 1.5 }
const item = (p: object) => ({ insumoId: null, subReceitaId: null, quantidade: 1, unidade: "G" as const, quantidadeEhBruta: true, ordem: 0, ...p })

describe("estimativa de custo da receita", () => {
  it("converte KG do item e do rendimento, aplica fator de correção e perda", () => {
    const e = estimarCustoDaReceita(
      {
        rendimentoQtde: 1,
        rendimentoUnidade: "KG",
        perdaPercent: 20,
        itens: [
          item({ insumoId: "f", quantidade: 0.5, unidade: "KG" }), // 500 g × 0,7 = 350
          item({ insumoId: "m", quantidade: 100, quantidadeEhBruta: false }), // 100 × 1,25 × 4 = 500
          item({ subReceitaId: "s", quantidade: 200 }), // 200 × 1,5 = 300
        ],
      },
      [farinha, morango],
      [massa],
    )
    expect(e?.custoTotalCentavos).toBeCloseTo(1150)
    expect(e?.rendimentoUtilBase).toBeCloseTo(800)
    expect(custoPorUnidadeDeVenda(e!)).toEqual({ rotulo: "Custo por kg", centavos: expect.closeTo(1437.5) })
    expect(rendimentoLegivel(e!)).toBe("800 g")
  })

  it("não estima sem permissão de custo, com unidade incompatível ou perda de 100%", () => {
    const base = { rendimentoQtde: 10, rendimentoUnidade: "UN" as const, perdaPercent: 0 }
    expect(estimarCustoDaReceita({ ...base, itens: [item({ insumoId: "f" })] }, [{ ...farinha, custoPorUnidadeBaseCentavos: null }], [])).toBeNull()
    expect(estimarCustoDaReceita({ ...base, itens: [item({ insumoId: "f", unidade: "L" })] }, [farinha], [])).toBeNull()
    expect(estimarCustoDaReceita({ ...base, perdaPercent: 100, itens: [item({ insumoId: "f" })] }, [farinha], [])).toBeNull()
  })
})
