import { describe, expect, it } from "vitest"
import {
  explodirInsumos,
  type CatalogoDeProducao,
  type InsumoParaExplosao,
  type ProdutoParaExplosao,
  type ReceitaParaExplosao,
} from "@/lib/domain/explosao-insumos"
import { consolidarPreparosPorReceita } from "@/lib/domain/preparo-consolidado"

const farinha: InsumoParaExplosao = { id: "farinha", nome: "Farinha", unidadeBase: "G", fatorCorrecao: 1 }

function catalogo(produtos: ProdutoParaExplosao[], receitas: ReceitaParaExplosao[]): CatalogoDeProducao {
  return {
    produtos: new Map(produtos.map((p) => [p.id, p])),
    receitas: new Map(receitas.map((r) => [r.id, r])),
    insumos: new Map([[farinha.id, farinha]]),
  }
}

describe("preparo-consolidado (#198)", () => {
  it("soma fatores compartilhados e arredonda fornadas para cima", () => {
    const massa: ReceitaParaExplosao = {
      id: "massa",
      nome: "Massa",
      rendimentoQtde: 10,
      rendimentoUnidade: "UN",
      perdaPercent: 0,
      modoPreparo: "Misturar.",
      tempoPreparoMin: 30,
      itens: [{ insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: true }],
    }
    const cat = catalogo(
      [
        { id: "p1", itens: [{ receitaId: "massa", quantidade: 1, unidade: "UN" }] },
        { id: "p2", itens: [{ receitaId: "massa", quantidade: 1, unidade: "UN" }] },
      ],
      [massa],
    )

    // 3 + 4 = 7 unidades de massa; rendimento 10 → fator 0.7; fornadas 1; sobra 0.3
    const preparos = consolidarPreparosPorReceita(
      [
        { produtoId: "p1", quantidade: 3 },
        { produtoId: "p2", quantidade: 4 },
      ],
      cat,
    )

    expect(preparos).toEqual([
      {
        receitaId: "massa",
        nome: "Massa",
        modoPreparo: "Misturar.",
        tempoPreparoMin: 30,
        fator: 0.7,
        fornadas: 1,
        sobraFator: 0.3,
        rendimentoFicha: 10,
        rendimentoUtil: 10,
        rendimentoUnidade: "UN",
      },
    ])

    const insumos = explodirInsumos(
      [
        { produtoId: "p1", quantidade: 3 },
        { produtoId: "p2", quantidade: 4 },
      ],
      cat,
    )
    expect(insumos[0]?.quantidade.toString()).toBe("70")
  })

  it("separa rendimento da ficha do útil quando há perda", () => {
    const massa: ReceitaParaExplosao = {
      id: "massa",
      nome: "Massa",
      rendimentoQtde: 1000,
      rendimentoUnidade: "G",
      perdaPercent: 10,
      itens: [{ insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: true }],
    }
    const preparos = consolidarPreparosPorReceita(
      [{ produtoId: "p1", quantidade: 1 }],
      catalogo(
        [{ id: "p1", itens: [{ receitaId: "massa", quantidade: 900, unidade: "G" }] }],
        [massa],
      ),
    )
    expect(preparos[0]?.rendimentoFicha).toBe(1000)
    expect(preparos[0]?.rendimentoUtil).toBe(900)
  })

  it("conta sub-receita uma vez quando compartilhada", () => {
    const creme: ReceitaParaExplosao = {
      id: "creme",
      nome: "Creme",
      rendimentoQtde: 1,
      rendimentoUnidade: "UN",
      perdaPercent: 0,
      itens: [{ insumoId: "farinha", quantidade: 50, unidade: "G", quantidadeEhBruta: true }],
    }
    const massa: ReceitaParaExplosao = {
      id: "massa",
      nome: "Massa",
      rendimentoQtde: 1,
      rendimentoUnidade: "UN",
      perdaPercent: 0,
      itens: [
        { insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: true },
        { subReceitaId: "creme", quantidade: 1, unidade: "UN", quantidadeEhBruta: true },
      ],
    }
    const cat = catalogo(
      [{ id: "bolo", itens: [{ receitaId: "massa", quantidade: 1, unidade: "UN" }] }],
      [massa, creme],
    )
    const preparos = consolidarPreparosPorReceita([{ produtoId: "bolo", quantidade: 2 }], cat)
    expect(preparos.map((p) => [p.receitaId, p.fator, p.fornadas])).toEqual([
      ["creme", 2, 2],
      ["massa", 2, 2],
    ])
  })
})
