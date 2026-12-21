import { readFile } from "node:fs/promises"
import path from "node:path"

import { describe, expect, it, vi } from "vitest"

import {
  avaliarCasosAssistidosAoVivo,
  avaliarMotorMercado,
} from "./avaliacao-motor-mercado"
import { conjuntoDouradoMercadoSchema } from "@/lib/schemas/conjunto-dourado-mercado"

const FIXTURE = path.resolve(import.meta.dirname, "../../../tests/fixtures/conjunto-dourado-mercado.json")

async function carregarConjunto() {
  const bruto = await readFile(FIXTURE, "utf8")
  return conjuntoDouradoMercadoSchema.parse(JSON.parse(bruto))
}

describe("avaliarMotorMercado", () => {
  it("reproduz o conjunto dourado e supera o baseline documentado", async () => {
    const conjunto = await carregarConjunto()
    const resultado = await avaliarMotorMercado(conjunto)

    expect(resultado.sugestoes).toHaveLength(9)
    expect(resultado.sugestoes.reduce((total, item) => total + item.total, 0)).toBe(21)
    expect(resultado.sugestoes.reduce((total, item) => total + item.relevantes, 0)).toBe(20)
    expect(resultado.resumo.sugestaoPrecisao).toBeGreaterThan(conjunto.baseline.sugestaoPrecisao)
    expect(resultado.resumo.tamanhoAcertos).toBe(resultado.resumo.tamanhoTotal)
    expect(resultado.resumo.paginaAcertos).toBe(resultado.resumo.paginaTotal)
    expect(resultado.resumo.falhasDetectadas).toBe(resultado.resumo.falhasTotal)
    expect(resultado.comparacaoBaseline.sugestaoPrecisao.antes).toBe(0.3922)
    expect(resultado.comparacaoBaseline.sugestaoPrecisao.agora).toBeGreaterThan(0.95)
    expect(resultado.comparacaoBaseline.tamanhoAcertos).toMatchObject({ antes: 5, agora: 12, total: 12 })
    expect(resultado.comparacaoBaseline.paginaAcertos).toMatchObject({ antes: 1, agora: 4, total: 4 })
    expect(resultado.comparacaoBaseline.falhasDetectadas).toMatchObject({ antes: 1, agora: 3, total: 3 })
  }, 15_000)

  it("não sugere farinha láctea nem biscoito para farinha de trigo", async () => {
    const conjunto = await carregarConjunto()
    const resultado = await avaliarMotorMercado(conjunto)
    const farinha = resultado.sugestoes.find((item) => item.insumo === "Farinha de trigo")

    expect(farinha?.sugeridos.map((item) => item.nome)).toEqual([
      "Farinha De Trigo Dona Benta Papel 1kg",
      "Farinha de Trigo Dona Benta Tradicional 1kg",
      "Farinha de Trigo Especial Nita 25Kg",
      "Farinha de Trigo Integral Famiglia Venturelli 1kg",
    ])
    expect(farinha?.sugeridos.some((item) => /láctea|biscoito/i.test(item.nome))).toBe(false)
  }, 15_000)
})

describe("avaliarCasosAssistidosAoVivo", () => {
  it("compara nome, preço e tamanho e limita a quantidade de chamadas", async () => {
    const extrair = vi.fn(async () => ({
      nome: "Leite Fermentado Yakult 40 com 6 Unidades",
      precoCentavos: 1499,
      tamanhoTexto: "80g com 6 Unidades",
      quantidadeBase: 480,
      unidadeBase: "G" as const,
      modelo: "recursive/flint-v1.1:free",
      custoCentavos: 0,
      latenciaMs: 1200,
    }))

    const casos = [
      {
        id: "ia-1",
        mercado: "PAGUE_MENOS" as const,
        url: "https://www.superpaguemenos.com.br/iog-ferment-yakult-40-c-6-80g-desn/p",
        nomeContem: "Yakult",
        precoCentavosEsperado: 1499,
        tamanhoEsperado: { quantidadeBase: 480, unidadeBase: "G" as const },
      },
      {
        id: "ia-2",
        mercado: "TENDA" as const,
        url: "https://www.tendaatacado.com.br/produto/farinha-de-trigo-tradicional-dona-benta-1kg-156",
        nomeContem: "Farinha de trigo Dona Benta",
        precoCentavosEsperado: 539,
        tamanhoEsperado: { quantidadeBase: 1000, unidadeBase: "G" as const },
      },
    ]

    const resultado = await avaliarCasosAssistidosAoVivo(casos, extrair, 1)

    expect(extrair).toHaveBeenCalledTimes(1)
    expect(resultado).toHaveLength(1)
    expect(resultado[0]).toMatchObject({
      id: "ia-1",
      ok: true,
      acertouNome: true,
      acertouPreco: true,
      acertouTamanho: true,
      custoCentavos: 0,
    })
  })

  it("registra a falha sem interromper os outros casos", async () => {
    const extrair = vi.fn(async () => {
      throw new Error("robots.txt bloqueou")
    })
    const resultado = await avaliarCasosAssistidosAoVivo(
      [
        {
          id: "ia-falha",
          mercado: "TENDA" as const,
          url: "https://www.tendaatacado.com.br/produto/x",
          nomeContem: "x",
          precoCentavosEsperado: 100,
          tamanhoEsperado: null,
        },
      ],
      extrair,
      3,
    )
    expect(resultado[0]).toMatchObject({ ok: false, erro: "robots.txt bloqueou", custoCentavos: 0 })
  })
})
