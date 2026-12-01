import { describe, expect, it } from "vitest"
import {
  explodirInsumos,
  type CatalogoDeProducao,
  type InsumoParaExplosao,
  type ProdutoParaExplosao,
  type ReceitaParaExplosao,
} from "@/lib/domain/explosao-insumos"

const farinha: InsumoParaExplosao = { id: "farinha", nome: "Farinha", unidadeBase: "G", fatorCorrecao: "1.2" }
const leite: InsumoParaExplosao = { id: "leite", nome: "Leite", unidadeBase: "ML", fatorCorrecao: 1 }
const caixa: InsumoParaExplosao = { id: "caixa", nome: "Caixa", unidadeBase: "UN", fatorCorrecao: 1 }

function catalogo(produtos: ProdutoParaExplosao[], receitas: ReceitaParaExplosao[] = [], insumos: InsumoParaExplosao[] = [farinha, leite, caixa]): CatalogoDeProducao {
  return {
    produtos: new Map(produtos.map((p) => [p.id, p])),
    receitas: new Map(receitas.map((r) => [r.id, r])),
    insumos: new Map(insumos.map((i) => [i.id, i])),
  }
}

function resumo(resultado: ReturnType<typeof explodirInsumos>) {
  return Object.fromEntries(resultado.map((n) => [n.insumoId, n.quantidade.toString()]))
}

/** Receita de rendimento unitário (1 UN, sem perda) com um insumo de farinha. */
function receitaUnitaria(quantidadeEhBruta: boolean): ReceitaParaExplosao {
  return {
    id: "massa",
    nome: "Massa",
    rendimentoQtde: 1,
    rendimentoUnidade: "UN",
    perdaPercent: 0,
    itens: [{ insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta }],
  }
}

describe("explosão de insumos RF-503 — insumo direto", () => {
  it("multiplica a quantidade bruta do insumo direto sem reaplicar o fator de correção", () => {
    const cat = catalogo([{ id: "pao", itens: [{ insumoId: "farinha", quantidade: 200, unidade: "G" }] }])
    expect(resumo(explodirInsumos([{ produtoId: "pao", quantidade: 3 }], cat))).toEqual({ farinha: "600" })
  })

  it("converte KG e L para a unidade base", () => {
    const cat = catalogo([{ id: "bolo", itens: [{ insumoId: "farinha", quantidade: "0.5", unidade: "KG" }, { insumoId: "leite", quantidade: "0.25", unidade: "L" }] }])
    expect(resumo(explodirInsumos([{ produtoId: "bolo", quantidade: 2 }], cat))).toEqual({ farinha: "1000", leite: "500" })
  })

  it("inclui embalagens (insumo do tipo UN) na necessidade", () => {
    const cat = catalogo([{ id: "doce", itens: [{ insumoId: "caixa", quantidade: 1, unidade: "UN" }] }])
    expect(resumo(explodirInsumos([{ produtoId: "doce", quantidade: 12 }], cat))).toEqual({ caixa: "12" })
  })
})

describe("explosão de insumos RF-503 — caso fixo da ADR 0014", () => {
  const produto = (): ProdutoParaExplosao => ({
    id: "pao",
    itens: [{ insumoId: "farinha", quantidade: 200, unidade: "G" }, { receitaId: "massa", quantidade: 1, unidade: "UN" }],
  })

  it("200 g diretos + 100 g líquidos com FC 1,2 = 320 g por produto", () => {
    expect(resumo(explodirInsumos([{ produtoId: "pao", quantidade: 1 }], catalogo([produto()], [receitaUnitaria(false)])))).toEqual({ farinha: "320" })
    expect(resumo(explodirInsumos([{ produtoId: "pao", quantidade: 10 }], catalogo([produto()], [receitaUnitaria(false)])))).toEqual({ farinha: "3200" })
  })

  it("se a receita informa 100 g brutos, o total é 300 g por produto", () => {
    expect(resumo(explodirInsumos([{ produtoId: "pao", quantidade: 1 }], catalogo([produto()], [receitaUnitaria(true)])))).toEqual({ farinha: "300" })
  })

  it("nunca aplica o fator de correção duas vezes ao mesmo insumo", () => {
    const soDireto = catalogo([{ id: "pao", itens: [{ insumoId: "farinha", quantidade: 200, unidade: "G" }] }])
    expect(resumo(explodirInsumos([{ produtoId: "pao", quantidade: 1 }], soDireto))).toEqual({ farinha: "200" })
  })
})

describe("explosão de insumos RF-503 — receita, rendimento e perda", () => {
  it("usa a fração quantidade ÷ rendimento útil (seção 10.4)", () => {
    const receita: ReceitaParaExplosao = {
      id: "brigadeiro",
      rendimentoQtde: 10,
      rendimentoUnidade: "UN",
      perdaPercent: 10,
      itens: [{ insumoId: "leite", quantidade: 900, unidade: "ML", quantidadeEhBruta: true }],
    }
    // rendimento útil = 9 un; o produto usa 3 un → 1/3 da receita → 300 ml; 2 produtos → 600 ml.
    const cat = catalogo([{ id: "caixa3", itens: [{ receitaId: "brigadeiro", quantidade: 3, unidade: "UN" }] }], [receita])
    expect(resumo(explodirInsumos([{ produtoId: "caixa3", quantidade: 2 }], cat))).toEqual({ leite: "600" })
  })

  it("mantém precisão decimal em frações repetentes (sem ponto flutuante)", () => {
    const receita: ReceitaParaExplosao = { id: "r", rendimentoQtde: 3, rendimentoUnidade: "UN", perdaPercent: 0, itens: [{ insumoId: "leite", quantidade: 100, unidade: "ML", quantidadeEhBruta: true }] }
    const cat = catalogo([{ id: "p", itens: [{ receitaId: "r", quantidade: 1, unidade: "UN" }] }], [receita])
    expect(resumo(explodirInsumos([{ produtoId: "p", quantidade: 3 }], cat))).toEqual({ leite: "100" })
    expect(resumo(explodirInsumos([{ produtoId: "p", quantidade: 1 }], cat))).toEqual({ leite: "33.333" })
  })

  it("soma sem erro de binário: 0,1 g × 3 = 0,3 g", () => {
    const cat = catalogo([{ id: "p", itens: [{ insumoId: "farinha", quantidade: 0.1, unidade: "G" }] }])
    expect(resumo(explodirInsumos([{ produtoId: "p", quantidade: 3 }], cat))).toEqual({ farinha: "0.3" })
  })

  it("aceita rendimento e item de receita em KG/L, convertendo para a unidade base", () => {
    const receita: ReceitaParaExplosao = { id: "r", rendimentoQtde: 1, rendimentoUnidade: "KG", perdaPercent: 0, itens: [{ insumoId: "farinha", quantidade: 0.8, unidade: "KG", quantidadeEhBruta: true }] }
    const cat = catalogo([{ id: "p", itens: [{ receitaId: "r", quantidade: 250, unidade: "G" }] }], [receita])
    // 250 g de 1 kg de massa → 1/4 → 200 g de farinha por produto.
    expect(resumo(explodirInsumos([{ produtoId: "p", quantidade: 2 }], cat))).toEqual({ farinha: "400" })
  })

  it("aplica o FC uma vez nos itens da receita só quando a quantidade é líquida", () => {
    const receita: ReceitaParaExplosao = {
      id: "r",
      rendimentoQtde: 1,
      rendimentoUnidade: "UN",
      perdaPercent: 0,
      itens: [
        { insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: false },
        { insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: true },
      ],
    }
    const cat = catalogo([{ id: "p", itens: [{ receitaId: "r", quantidade: 1, unidade: "UN" }] }], [receita])
    expect(resumo(explodirInsumos([{ produtoId: "p", quantidade: 1 }], cat))).toEqual({ farinha: "220" })
  })
})

describe("explosão de insumos RF-503 — sub-receita de um nível", () => {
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

  it("explode a sub-receita aplicando o FC dos próprios itens uma única vez", () => {
    const cat = catalogo([{ id: "fatia", itens: [{ receitaId: "torta", quantidade: 1, unidade: "UN" }] }], [torta, recheio])
    // fator da torta = 1/2; recheio: 250/500 = 1/2 → 400 g líquidos × 1,2 = 480 g × 1/2 × 1/2 = 120 g.
    // leite: 200 × 1/2 = 100 ml.
    expect(resumo(explodirInsumos([{ produtoId: "fatia", quantidade: 1 }], cat))).toEqual({ farinha: "120", leite: "100" })
    expect(resumo(explodirInsumos([{ produtoId: "fatia", quantidade: 4 }], cat))).toEqual({ farinha: "480", leite: "400" })
  })

  it("rejeita sub-receita de sub-receita e referências inexistentes", () => {
    const profunda: ReceitaParaExplosao = { ...recheio, itens: [{ subReceitaId: "torta", quantidade: 100, unidade: "UN", quantidadeEhBruta: true }] }
    const cat = catalogo([{ id: "fatia", itens: [{ receitaId: "torta", quantidade: 1, unidade: "UN" }] }], [torta, profunda])
    expect(() => explodirInsumos([{ produtoId: "fatia", quantidade: 1 }], cat)).toThrow("Sub-receitas de sub-receitas não são permitidas")
    const semSub = catalogo([{ id: "fatia", itens: [{ receitaId: "torta", quantidade: 1, unidade: "UN" }] }], [torta])
    expect(() => explodirInsumos([{ produtoId: "fatia", quantidade: 1 }], semSub)).toThrow("Sub-receita (recheio) não foi encontrado")
  })

  it("rejeita ciclo de receitas pela profundidade máxima", () => {
    const ciclica: ReceitaParaExplosao = { id: "c", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, itens: [{ subReceitaId: "c", quantidade: 1, unidade: "UN", quantidadeEhBruta: true }] }
    const cat = catalogo([{ id: "p", itens: [{ receitaId: "c", quantidade: 1, unidade: "UN" }] }], [ciclica])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], cat)).toThrow("Sub-receitas de sub-receitas")
  })
})

describe("explosão de insumos RF-503 — agregação de insumo compartilhado", () => {
  it("soma o mesmo insumo vindo de produtos, receitas e sub-receitas diferentes", () => {
    const sub: ReceitaParaExplosao = { id: "sub", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, itens: [{ insumoId: "farinha", quantidade: 10, unidade: "G", quantidadeEhBruta: true }] }
    const massa: ReceitaParaExplosao = {
      id: "massa",
      rendimentoQtde: 1,
      rendimentoUnidade: "UN",
      perdaPercent: 0,
      itens: [{ insumoId: "farinha", quantidade: 100, unidade: "G", quantidadeEhBruta: true }, { subReceitaId: "sub", quantidade: 2, unidade: "UN", quantidadeEhBruta: true }],
    }
    const cat = catalogo(
      [
        { id: "a", itens: [{ insumoId: "farinha", quantidade: 50, unidade: "G" }, { receitaId: "massa", quantidade: 1, unidade: "UN" }] },
        { id: "b", itens: [{ receitaId: "sub", quantidade: 3, unidade: "UN" }, { insumoId: "caixa", quantidade: 1, unidade: "UN" }] },
      ],
      [massa, sub],
    )
    // a (×2): 2 × (50 + 100 + 2×10) = 340; b (×4): 4 × 3 × 10 = 120 → farinha 460.
    const resultado = explodirInsumos([{ produtoId: "a", quantidade: 2 }, { produtoId: "b", quantidade: 4 }], cat)
    expect(resumo(resultado)).toEqual({ caixa: "4", farinha: "460" })
    expect(resultado.map((n) => n.insumoId)).toEqual(["caixa", "farinha"])
    expect(resultado.find((n) => n.insumoId === "farinha")?.unidadeBase).toBe("G")
  })

  it("devolve lista vazia sem produção e é determinística", () => {
    const cat = catalogo([{ id: "p", itens: [{ insumoId: "farinha", quantidade: 1, unidade: "G" }] }])
    expect(explodirInsumos([], cat)).toEqual([])
    expect(explodirInsumos([{ produtoId: "p", quantidade: 2 }], cat)).toEqual(explodirInsumos([{ produtoId: "p", quantidade: 2 }], cat))
  })

  it("arredonda a necessidade para 3 casas, meio para cima", () => {
    const cat = catalogo([{ id: "p", itens: [{ insumoId: "farinha", quantidade: "0.0005", unidade: "G" }] }])
    expect(resumo(explodirInsumos([{ produtoId: "p", quantidade: 1 }], cat))).toEqual({ farinha: "0.001" })
  })
})

describe("explosão de insumos RF-503 — erros em português", () => {
  const cat = catalogo(
    [{ id: "p", nome: "Pão", itens: [{ insumoId: "farinha", quantidade: 1, unidade: "G" }] }],
    [{ id: "r", nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, itens: [] }],
  )

  it("rejeita quantidade planejada inválida e produto desconhecido", () => {
    for (const quantidade of [0, -2, 1.5]) {
      expect(() => explodirInsumos([{ produtoId: "p", quantidade }], cat)).toThrow("A quantidade planejada de cada produto precisa ser um inteiro maior que zero.")
    }
    expect(() => explodirInsumos([{ produtoId: "x", quantidade: 1 }], cat)).toThrow("Produto (x) não foi encontrado")
  })

  it("rejeita unidade incompatível com o insumo", () => {
    const errado = catalogo([{ id: "p", itens: [{ insumoId: "farinha", quantidade: 1, unidade: "ML" }] }])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], errado)).toThrow('A unidade do item é incompatível com a unidade base do insumo "Farinha".')
  })

  it("rejeita item sem referência única, quantidade não positiva e perda inválida", () => {
    const ambos = catalogo([{ id: "p", nome: "Pão", itens: [{ insumoId: "farinha", receitaId: "r", quantidade: 1, unidade: "G" }] }], [])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], ambos)).toThrow("exatamente um insumo ou uma receita")
    const nenhum = catalogo([{ id: "p", itens: [{ quantidade: 1, unidade: "G" }] }])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], nenhum)).toThrow("exatamente um insumo ou uma receita")
    const zerado = catalogo([{ id: "p", itens: [{ insumoId: "farinha", quantidade: 0, unidade: "G" }] }])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], zerado)).toThrow("precisa ser maior que zero")
    const texto = catalogo([{ id: "p", itens: [{ insumoId: "farinha", quantidade: "abc", unidade: "G" }] }])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], texto)).toThrow("precisa ser um número válido")
    const perda = catalogo([{ id: "p", itens: [{ receitaId: "r", quantidade: 1, unidade: "UN" }] }], [{ id: "r", nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 100, itens: [] }])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], perda)).toThrow('A perda da receita "Massa" precisa ser menor que 100%.')
  })

  it("rejeita fator de correção menor que 1, receita sem rendimento e unidade divergente do rendimento", () => {
    const fcBaixo = catalogo(
      [{ id: "p", itens: [{ receitaId: "r", quantidade: 1, unidade: "UN" }] }],
      [{ id: "r", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, itens: [{ insumoId: "farinha", quantidade: 1, unidade: "G", quantidadeEhBruta: false }] }],
      [{ ...farinha, fatorCorrecao: "0.9" }],
    )
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], fcBaixo)).toThrow("O fator de correção precisa ser maior ou igual a 1.")
    const semRendimento = catalogo([{ id: "p", itens: [{ receitaId: "r", quantidade: 1, unidade: "UN" }] }], [{ id: "r", rendimentoQtde: 0, rendimentoUnidade: "UN", perdaPercent: 0, itens: [] }])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], semRendimento)).toThrow("O rendimento da receita r precisa ser maior que zero.")
    const unidade = catalogo([{ id: "p", itens: [{ receitaId: "r", quantidade: 1, unidade: "G" }] }], [{ id: "r", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, itens: [] }])
    expect(() => explodirInsumos([{ produtoId: "p", quantidade: 1 }], unidade)).toThrow("precisa corresponder ao rendimento da receita")
  })
})
