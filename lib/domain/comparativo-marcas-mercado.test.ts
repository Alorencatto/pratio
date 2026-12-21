import { describe, expect, it } from "vitest"

import {
  melhorEconomiaDasLinhas,
  montarLinhasComparativoDoInsumo,
  nomeProdutoContemMarca,
  type FonteCatalogoComparativo,
  type InsumoParaComparativo,
  type ProdutoCatalogoComparativo,
} from "./comparativo-marcas-mercado"

const DATA = new Date("2026-12-21T13:00:00.000Z")

const FONTES: FonteCatalogoComparativo[] = [
  {
    id: "pm",
    codigo: "PAGUE_MENOS",
    nome: "Super Pague Menos",
    ultimaColetaOkEm: DATA,
    ultimaFalhaEm: null,
    ultimoErro: null,
  },
  {
    id: "sv",
    codigo: "SAO_VICENTE",
    nome: "São Vicente",
    ultimaColetaOkEm: DATA,
    ultimaFalhaEm: null,
    ultimoErro: null,
  },
  {
    id: "td",
    codigo: "TENDA",
    nome: "Tenda Atacado",
    ultimaColetaOkEm: DATA,
    ultimaFalhaEm: null,
    ultimoErro: null,
  },
]

function produto(
  id: string,
  fonteId: string,
  nome: string,
  precoCentavos: number,
  tamanhoTexto = "1kg",
  quantidadeBase = 1000,
  unidadeBase = "G",
): ProdutoCatalogoComparativo {
  return {
    id,
    fonteId,
    nome,
    url: `https://exemplo.local/${id}`,
    comparavel: true,
    unidadeBase,
    precoCentavos,
    quantidadeBase,
    tamanhoTexto,
    coletadoEm: DATA,
  }
}

const FARINHA: InsumoParaComparativo = {
  id: "ins-farinha",
  nome: "Farinha de trigo",
  unidadeBase: "G",
  custoPorUnidadeBaseCentavos: 0.89,
  ligacoesMercado: [],
}

function mapaPorFonte(produtos: readonly ProdutoCatalogoComparativo[]) {
  const mapa = new Map<string, ProdutoCatalogoComparativo[]>()
  for (const item of produtos) {
    const atual = mapa.get(item.fonteId) ?? []
    atual.push(item)
    mapa.set(item.fonteId, atual)
  }
  return mapa
}

describe("comparativo-marcas-mercado (#227)", () => {
  it("compara o texto da marca sem diferenciar maiúsculas ou acentos", () => {
    expect(nomeProdutoContemMarca("Farinha de Trigo Dona Benta Tradicional 1kg", "")).toBe(true)
    expect(nomeProdutoContemMarca("Farinha de Trigo Dona Benta Tradicional 1kg", "dona benta")).toBe(true)
    expect(nomeProdutoContemMarca("Açúcar Refinado União 1kg", "uniao")).toBe(true)
    expect(nomeProdutoContemMarca("Farinha de Trigo Renata 1kg", "Dona Benta")).toBe(false)
    expect(nomeProdutoContemMarca("Farinha de Trigo Renata 1kg", "---")).toBe(false)
  })

  it("sem texto em Marca lista todas as marcas comparáveis e bloqueia tipos incompatíveis da #225", () => {
    const catalogo = mapaPorFonte([
      produto("pm-db-1", "pm", "Farinha de Trigo Dona Benta Tradicional 1kg", 499),
      produto("pm-fv-1", "pm", "Farinha de Trigo Integral Famiglia Venturelli 1kg", 629),
      produto("pm-lac", "pm", "Farinha Láctea Nestlé Tradicional 210g", 890, "210g", 210),
      produto("pm-ros", "pm", "Farinha de Rosca Angélica 500g", 590, "500g", 500),
      produto("pm-bis", "pm", "Biscoito de Maizena Marilan com Farinha Láctea 300g", 599, "300g", 300),
      produto("pm-kib", "pm", "Trigo para Kibe Angélica 500g", 1199, "500g", 500),
      produto("sv-db-1", "sv", "Farinha De Trigo Dona Benta Papel 1kg", 559),
      produto("td-ni-25", "td", "Farinha de Trigo Especial Nita 25Kg", 9489, "25Kg", 25000),
    ])

    const linhas = montarLinhasComparativoDoInsumo(FARINHA, FONTES, catalogo)
    expect(linhas.map((item) => item.produtoNome)).toEqual([
      "Farinha De Trigo Dona Benta Papel 1kg",
      "Farinha de Trigo Dona Benta Tradicional 1kg",
      "Farinha de Trigo Especial Nita 25Kg",
      "Farinha de Trigo Integral Famiglia Venturelli 1kg",
    ])

    const linhaNita = linhas.find((item) => item.produtoNome === "Farinha de Trigo Especial Nita 25Kg")!
    expect(linhaNita.mercados.find((m) => m.codigo === "PAGUE_MENOS")).toMatchObject({
      comparavel: false,
      preco: null,
      aviso: null,
    })
    expect(linhaNita.mercados.find((m) => m.codigo === "TENDA")?.preco).toEqual({
      valor: 3.7956,
      rotulo: "kg",
    })
  })

  it("com texto Dona Benta mantém apenas produtos da marca e separa tamanhos diferentes por unidade base", () => {
    const catalogo = mapaPorFonte([
      produto("pm-db-1", "pm", "Farinha de Trigo Dona Benta Tradicional 1kg", 499, "1kg", 1000),
      produto("pm-db-5", "pm", "Farinha de Trigo Dona Benta Tradicional 5kg", 2295, "5kg", 5000),
      produto("sv-db-1", "sv", "Farinha De Trigo Dona Benta Tradicional 1kg", 559, "1kg", 1000),
      produto("td-ni-25", "td", "Farinha de Trigo Especial Nita 25Kg", 9489, "25Kg", 25000),
    ])

    const linhas = montarLinhasComparativoDoInsumo(FARINHA, FONTES, catalogo, { marca: "dona benta" })
    expect(linhas).toHaveLength(2)

    const pacote1kg = linhas.find((item) => item.produtoNome?.includes("1kg"))!
    expect(pacote1kg.mercados.find((m) => m.codigo === "PAGUE_MENOS")?.preco).toEqual({ valor: 4.99, rotulo: "kg" })
    expect(pacote1kg.mercados.find((m) => m.codigo === "SAO_VICENTE")?.preco).toEqual({ valor: 5.59, rotulo: "kg" })
    expect(pacote1kg.mercados.find((m) => m.codigo === "TENDA")?.preco).toBeNull()
    expect(pacote1kg.menorPrecoPorUnidadeBaseCentavos).toBe(0.499)

    const pacote5kg = linhas.find((item) => item.produtoNome?.includes("5kg"))!
    expect(pacote5kg.mercados.find((m) => m.codigo === "PAGUE_MENOS")?.preco).toEqual({ valor: 4.59, rotulo: "kg" })
    expect(pacote5kg.mercados.find((m) => m.codigo === "SAO_VICENTE")?.preco).toBeNull()
    expect(pacote5kg.mercados.find((m) => m.codigo === "TENDA")?.preco).toBeNull()
  })

  it("converte também insumos em litro e unidade mantendo pacotes separados", () => {
    const leite: InsumoParaComparativo = {
      id: "ins-leite",
      nome: "Leite integral",
      unidadeBase: "ML",
      custoPorUnidadeBaseCentavos: 0.6,
      ligacoesMercado: [],
    }
    const ovos: InsumoParaComparativo = {
      id: "ins-ovos",
      nome: "Ovos brancos",
      unidadeBase: "UN",
      custoPorUnidadeBaseCentavos: 100,
      ligacoesMercado: [],
    }
    const catalogo = mapaPorFonte([
      produto("lt-1", "pm", "Leite Integral Italac 1l", 489, "1l", 1000, "ML"),
      produto("lt-12", "td", "Pack Leite Integral Italac 1l com 12 Unidades", 5280, "1l com 12 Unidades", 12000, "ML"),
      produto("ov-12", "pm", "Ovos Brancos Mantiqueira 12 Unidades", 1080, "12 Unidades", 12, "UN"),
      produto("ov-20", "td", "Ovos Brancos Mantiqueira 20 Unidades", 1600, "20 Unidades", 20, "UN"),
    ])

    const linhasLeite = montarLinhasComparativoDoInsumo(leite, FONTES, catalogo, { marca: "Italac" })
    expect(linhasLeite).toHaveLength(2)
    expect(linhasLeite.map((l) => l.mercados.find((m) => m.preco)?.preco?.rotulo)).toEqual(["L", "L"])

    const linhasOvos = montarLinhasComparativoDoInsumo(ovos, FONTES, catalogo, { marca: "Mantiqueira" })
    expect(linhasOvos).toHaveLength(2)
    expect(linhasOvos.map((l) => l.mercados.find((m) => m.preco)?.preco?.rotulo)).toEqual(["un", "un"])
  })

  it("devolve lista vazia quando a marca escrita não encontra nenhuma oferta compatível", () => {
    const catalogo = mapaPorFonte([
      produto("pm-db-1", "pm", "Farinha de Trigo Dona Benta Tradicional 1kg", 499),
    ])

    const linhas = montarLinhasComparativoDoInsumo(FARINHA, FONTES, catalogo, { marca: "Marca Inexistente" })
    expect(linhas).toEqual([])
  })

  it("identifica a ligação confirmada e mantém as demais marcas visíveis como sugestão", () => {
    const confirmado = produto("pm-fv-1", "pm", "Farinha de Trigo Integral Famiglia Venturelli 1kg", 629)
    const insumoComConfirmacao: InsumoParaComparativo = {
      ...FARINHA,
      ligacoesMercado: [
        {
          status: "CONFIRMADO",
          fonteId: "pm",
          produto: {
            id: confirmado.id,
            nome: confirmado.nome,
            url: confirmado.url,
            comparavel: confirmado.comparavel,
            unidadeBase: confirmado.unidadeBase,
            precoCentavos: confirmado.precoCentavos,
            quantidadeBase: confirmado.quantidadeBase,
            tamanhoTexto: confirmado.tamanhoTexto,
            coletadoEm: confirmado.coletadoEm,
          },
        },
      ],
    }
    const catalogo = mapaPorFonte([
      confirmado,
      produto("pm-db-1", "pm", "Farinha de Trigo Dona Benta Tradicional 1kg", 499),
      produto("td-ni-25", "td", "Farinha de Trigo Especial Nita 25Kg", 9489, "25Kg", 25000),
    ])

    const linhas = montarLinhasComparativoDoInsumo(insumoComConfirmacao, FONTES, catalogo)
    expect(linhas).toHaveLength(3)
    expect(linhas[0]).toMatchObject({
      produtoNome: "Farinha de Trigo Integral Famiglia Venturelli 1kg",
      confirmada: true,
    })
    expect(linhas[0]?.mercados.find((m) => m.codigo === "PAGUE_MENOS")?.status).toBe("CONFIRMADO")
    expect(linhas.slice(1).every((linha) => !linha.confirmada)).toBe(true)
    expect(
      linhas
        .find((l) => l.produtoNome === "Farinha de Trigo Dona Benta Tradicional 1kg")
        ?.mercados.find((m) => m.codigo === "PAGUE_MENOS")?.status,
    ).toBe("PENDENTE")
    expect(melhorEconomiaDasLinhas(linhas)).toBeLessThan(-50)
  })
})
