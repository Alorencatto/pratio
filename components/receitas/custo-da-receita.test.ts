import { describe, expect, it } from "vitest"

import { custoPorUnidadeDeVenda, estimarCustoDaReceita, estimarRendimentoDosItens, rendimentoLegivel } from "./custo-da-receita"

const farinha = { id: "f", nome: "Farinha", unidadeBase: "G" as const, custoPorUnidadeBaseCentavos: 0.7, fatorCorrecao: 1, fatorCoccao: 1 }
const morango = { id: "m", nome: "Morango", unidadeBase: "G" as const, custoPorUnidadeBaseCentavos: 4, fatorCorrecao: 1.25, fatorCoccao: 1 }
const azeite = { id: "a", nome: "Azeite", unidadeBase: "ML" as const, custoPorUnidadeBaseCentavos: 1, fatorCorrecao: 1, fatorCoccao: 1 }
const arroz = { id: "ar", nome: "Arroz", unidadeBase: "G" as const, custoPorUnidadeBaseCentavos: 1, fatorCorrecao: 1, fatorCoccao: 2.5 }
const frango = { id: "fr", nome: "Frango", unidadeBase: "G" as const, custoPorUnidadeBaseCentavos: 1, fatorCorrecao: 1.05, fatorCoccao: 0.75 }
const massa = { id: "s", nome: "Massa", rendimentoUnidade: "G" as const, custoPorRendimentoCentavos: 1.5 }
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
    expect(e?.itens.map((linha) => ({ nome: linha.nome, custo: Math.round(linha.custoCentavos) }))).toEqual([
      { nome: "Farinha", custo: 350 },
      { nome: "Morango", custo: 500 },
      { nome: "Massa", custo: 300 },
    ])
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

describe("rendimento sugerido pelos itens", () => {
  it("soma quantidades líquidas na mesma base e aplica FCoc", () => {
    const r = estimarRendimentoDosItens(
      [
        item({ insumoId: "f", quantidade: 0.5, unidade: "KG" }),
        item({ insumoId: "m", quantidade: 100, quantidadeEhBruta: true }),
      ],
      [farinha, morango],
      [],
    )
    // 500 g × 1 + (100/1,25) × 1 = 500 + 80
    expect(r).toEqual({ rendimentoQtde: 580, rendimentoUnidade: "G" })
  })

  it("com quantidade bruta aplica FC e FCoc; sem bruta aplica só FCoc", () => {
    expect(
      estimarRendimentoDosItens(
        [
          item({ insumoId: "ar", quantidade: 100, quantidadeEhBruta: true }),
          item({ insumoId: "fr", quantidade: 105, quantidadeEhBruta: true }),
        ],
        [arroz, frango],
        [],
      ),
    ).toEqual({ rendimentoQtde: 325, rendimentoUnidade: "G" }) // 100×2,5 + (105/1,05)×0,75 = 250 + 75

    expect(
      estimarRendimentoDosItens(
        [
          item({ insumoId: "ar", quantidade: 100, quantidadeEhBruta: false }),
          item({ insumoId: "fr", quantidade: 100, quantidadeEhBruta: false }),
        ],
        [arroz, frango],
        [],
      ),
    ).toEqual({ rendimentoQtde: 325, rendimentoUnidade: "G" }) // 100×2,5 + 100×0,75
  })

  it("ao misturar massa e volume, converte para a base preferida com densidade 1", () => {
    expect(
      estimarRendimentoDosItens(
        [item({ insumoId: "f", quantidade: 100 }), item({ insumoId: "a", quantidade: 10, unidade: "ML" })],
        [farinha, azeite],
        [],
        "G",
      ),
    ).toEqual({ rendimentoQtde: 110, rendimentoUnidade: "G" })
  })
})
