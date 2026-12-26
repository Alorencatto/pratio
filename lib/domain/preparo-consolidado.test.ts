import { describe, expect, it } from "vitest"

import { explodirInsumos, type CatalogoDeProducao, type ReceitaParaExplosao } from "@/lib/domain/explosao-insumos"
import {
  consolidarPreparo,
  insumosDasReceitasConsolidadas,
} from "@/lib/domain/preparo-consolidado"

const farinha = { id: "farinha", nome: "Farinha", unidadeBase: "G" as const, fatorCorrecao: "1.2" }
const leite = { id: "leite", nome: "Leite", unidadeBase: "ML" as const, fatorCorrecao: 1 }
const caixa = { id: "caixa", nome: "Caixa", unidadeBase: "UN" as const, fatorCorrecao: 1 }

function catalogo(
  produtos: CatalogoDeProducao["produtos"] extends ReadonlyMap<string, infer P> ? P[] : never,
  receitas: ReceitaParaExplosao[],
): CatalogoDeProducao {
  return {
    produtos: new Map(produtos.map((p) => [p.id, p])),
    receitas: new Map(receitas.map((r) => [r.id, r])),
    insumos: new Map([farinha, leite, caixa].map((i) => [i.id, i])),
  }
}

describe("preparo consolidado (#198)", () => {
  const recheio: ReceitaParaExplosao = {
    id: "recheio",
    nome: "Recheio",
    rendimentoQtde: 500,
    rendimentoUnidade: "G",
    perdaPercent: 0,
    itens: [{ insumoId: "farinha", quantidade: 400, unidade: "G", quantidadeEhBruta: false }],
  }
  const torta: ReceitaParaExplosao = {
    id: "torta",
    nome: "Torta",
    rendimentoQtde: 2,
    rendimentoUnidade: "UN",
    perdaPercent: 0,
    itens: [
      { insumoId: "leite", quantidade: 200, unidade: "ML", quantidadeEhBruta: true },
      { subReceitaId: "recheio", quantidade: 250, unidade: "G", quantidadeEhBruta: true },
    ],
  }

  it("fornadas é o teto da quantidade pelo rendimento útil, com a sobra", () => {
    const massa: ReceitaParaExplosao = {
      id: "massa",
      nome: "Massa",
      rendimentoQtde: 1,
      rendimentoUnidade: "KG",
      perdaPercent: 20,
      itens: [{ insumoId: "farinha", quantidade: 800, unidade: "G", quantidadeEhBruta: true }],
    }
    const cat = catalogo(
      [{ id: "pao", itens: [{ receitaId: "massa", quantidade: 500, unidade: "G" }] }],
      [massa],
    )
    const [linha] = consolidarPreparo([{ produtoId: "pao", quantidade: 3 }], cat)
    // 3 × 500 g = 1,5 kg; rendimento útil = 0,8 kg → 2 fornadas, sobra 0,1 kg.
    expect(linha).toMatchObject({
      quantidadeNecessaria: "1.5",
      rendimento: "0.8",
      fornadas: 2,
      sobra: "0.1",
      unidade: "KG",
    })
  })

  it("sub-receita compartilhada é contada uma vez e os insumos batem com a explosão", () => {
    const sub: ReceitaParaExplosao = {
      id: "sub",
      nome: "Cobertura",
      rendimentoQtde: 1,
      rendimentoUnidade: "UN",
      perdaPercent: 0,
      itens: [{ insumoId: "farinha", quantidade: 10, unidade: "G", quantidadeEhBruta: true }],
    }
    const massa: ReceitaParaExplosao = {
      id: "massa",
      nome: "Massa",
      rendimentoQtde: 1,
      rendimentoUnidade: "UN",
      perdaPercent: 0,
      itens: [
        { insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: true },
        { subReceitaId: "sub", quantidade: 2, unidade: "UN", quantidadeEhBruta: true },
      ],
    }
    const cat = catalogo(
      [
        { id: "a", itens: [{ insumoId: "farinha", quantidade: 50, unidade: "G" }, { receitaId: "massa", quantidade: 1, unidade: "UN" }] },
        { id: "b", itens: [{ receitaId: "sub", quantidade: 3, unidade: "UN" }, { insumoId: "caixa", quantidade: 1, unidade: "UN" }] },
      ],
      [massa, sub],
    )
    const producao = [
      { produtoId: "a", quantidade: 2 },
      { produtoId: "b", quantidade: 4 },
    ]
    const preparos = consolidarPreparo(producao, cat)
    const cobertura = preparos.filter((p) => p.receitaId === "sub")
    expect(cobertura).toHaveLength(1)
    // a usa 2 × 2 = 4 e b usa 4 × 3 = 12 → 16 fornadas da cobertura.
    expect(cobertura[0]).toMatchObject({ quantidadeNecessaria: "16", fornadas: 16, sobra: "0" })

    const daReceita = insumosDasReceitasConsolidadas(preparos, cat)
    const explosao = Object.fromEntries(explodirInsumos(producao, cat).map((n) => [n.insumoId, n.quantidade.toString()]))
    // Farinha direta do produto a: 2 × 50 = 100. Caixa direta do produto b: 4. O restante vem das receitas.
    expect(daReceita.get("farinha")).toBe("360")
    expect({
      farinha: String(Number(daReceita.get("farinha")) + 100),
      caixa: "4",
    }).toEqual(explosao)
  })

  it("a soma de insumos da visão por receita bate com a explosão da torta", () => {
    const cat = catalogo(
      [{ id: "fatia", itens: [{ receitaId: "torta", quantidade: 1, unidade: "UN" }] }],
      [torta, recheio],
    )
    const producao = [{ produtoId: "fatia", quantidade: 4 }]
    const preparos = consolidarPreparo(producao, cat)
    expect(preparos.find((p) => p.receitaId === "torta")).toMatchObject({ quantidadeNecessaria: "4", fornadas: 2, sobra: "0" })
    expect(preparos.find((p) => p.receitaId === "recheio")).toMatchObject({
      papel: "SUB_RECEITA",
      quantidadeNecessaria: "500",
      fornadas: 1,
    })
    const daReceita = Object.fromEntries(insumosDasReceitasConsolidadas(preparos, cat))
    const explosao = Object.fromEntries(explodirInsumos(producao, cat).map((n) => [n.insumoId, n.quantidade.toString()]))
    expect(daReceita).toEqual(explosao)
  })
})
