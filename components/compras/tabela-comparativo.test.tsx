import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { PainelCompras } from "./painel-compras"
import { TabelaComparativo } from "./tabela-comparativo"
import type { ComparativoData } from "./tipos"

function textoDe(html: string): string {
  return html
    .replace(/<!--.*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

const FONTES = [
  { id: "pm", codigo: "PAGUE_MENOS", nome: "Super Pague Menos", ultimaColetaOkEm: null, ultimaFalhaEm: null, ultimoErro: null },
  { id: "sv", codigo: "SAO_VICENTE", nome: "São Vicente", ultimaColetaOkEm: null, ultimaFalhaEm: null, ultimoErro: null },
]

describe("TabelaComparativo e PainelCompras (#227)", () => {
  it("exibe o campo Marca ao lado de Alimento na aba Comparativo", () => {
    const vazio: ComparativoData = { fontes: FONTES, itens: [], proximoCursor: null }
    const html = renderToStaticMarkup(
      createElement(PainelCompras, {
        comparativoInicial: vazio,
        ligacoesIniciais: { itens: [], proximoCursor: null },
        listasIniciais: [],
      }),
    )
    expect(html).toContain("Alimento")
    expect(html).toContain("Marca")
    expect(html).toContain("id=\"marca-compras\"")
    expect(html).toContain("sem coleta")
  })

  it("exibe nome completo do produto, insumo, linha confirmada, sugestões e mercado vazio", () => {
    const dados: ComparativoData = {
      fontes: FONTES,
      proximoCursor: null,
      itens: [
        {
          linhaId: "ins-1:fv",
          insumoId: "ins-1",
          nome: "Farinha de trigo",
          produtoNome: "Farinha de Trigo Famiglia Venturelli 1kg",
          confirmada: true,
          unidadeBase: "G",
          precoCadastrado: { valor: 8.9, rotulo: "kg" },
          menorPrecoPorUnidadeBaseCentavos: 0.629,
          economiaPercentual: -29.3,
          mercados: [
            {
              fonteId: "pm",
              codigo: "PAGUE_MENOS",
              nome: "Super Pague Menos",
              status: "CONFIRMADO",
              produtoId: "p-1",
              produtoNome: "Farinha de Trigo Famiglia Venturelli 1kg",
              comparavel: true,
              preco: { valor: 6.29, rotulo: "kg" },
              precoPorUnidadeBaseCentavos: 0.629,
              coletadoEm: null,
              semDadosDesde: null,
              aviso: null,
            },
            {
              fonteId: "sv",
              codigo: "SAO_VICENTE",
              nome: "São Vicente",
              status: "SEM_OFERTA",
              comparavel: false,
              preco: null,
              precoPorUnidadeBaseCentavos: null,
              coletadoEm: null,
              semDadosDesde: null,
              aviso: null,
            },
          ],
        },
        {
          linhaId: "ins-1:db",
          insumoId: "ins-1",
          nome: "Farinha de trigo",
          produtoNome: "Farinha de Trigo Dona Benta Tradicional 1kg",
          confirmada: false,
          unidadeBase: "G",
          precoCadastrado: { valor: 8.9, rotulo: "kg" },
          menorPrecoPorUnidadeBaseCentavos: 0.499,
          economiaPercentual: -43.9,
          mercados: [
            {
              fonteId: "pm",
              codigo: "PAGUE_MENOS",
              nome: "Super Pague Menos",
              status: "PENDENTE",
              produtoId: "p-2",
              produtoNome: "Farinha de Trigo Dona Benta Tradicional 1kg",
              comparavel: true,
              preco: { valor: 4.99, rotulo: "kg" },
              precoPorUnidadeBaseCentavos: 0.499,
              coletadoEm: null,
              semDadosDesde: null,
              aviso: "Sugestão",
            },
            {
              fonteId: "sv",
              codigo: "SAO_VICENTE",
              nome: "São Vicente",
              status: "SEM_OFERTA",
              comparavel: false,
              preco: null,
              precoPorUnidadeBaseCentavos: null,
              coletadoEm: null,
              semDadosDesde: null,
              aviso: null,
            },
          ],
        },
      ],
    }

    const texto = textoDe(renderToStaticMarkup(createElement(TabelaComparativo, { dados, onHistorico: () => {} })))
    expect(texto).toContain("Farinha de Trigo Famiglia Venturelli 1kg")
    expect(texto).toContain("confirmada")
    expect(texto).toContain("Farinha de Trigo Dona Benta Tradicional 1kg")
    expect(texto).toContain("Farinha de trigo")
    expect(texto).toContain("sugestão")
    expect(texto).toContain("—")
  })

  it("mostra frase curta de lista vazia quando o filtro não tem oferta compatível", () => {
    const dados: ComparativoData = { fontes: FONTES, itens: [], proximoCursor: null }
    const texto = textoDe(
      renderToStaticMarkup(createElement(TabelaComparativo, { dados, temFiltro: true, onHistorico: () => {} })),
    )
    expect(texto).toBe("Nenhuma oferta compatível encontrada para o filtro informado.")
  })
})
