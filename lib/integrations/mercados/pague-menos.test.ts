import { readFileSync } from "node:fs"
import path from "node:path"

import { describe, expect, it } from "vitest"

import { extrairOfertaPagueMenos } from "./pague-menos"

const FIXTURES = path.resolve(import.meta.dirname, "../../../tests/fixtures/mercados")
const fixture = (nome: string) => readFileSync(path.join(FIXTURES, nome), "utf8")

describe("adaptador Pague Menos", () => {
  it("lê a oferta pública e completa o tamanho do multipack pelo slug", () => {
    const url = "https://www.superpaguemenos.com.br/iog-ferment-yakult-40-c-6-80g-desn/p"
    const oferta = extrairOfertaPagueMenos(fixture("pague-menos-produto.html"), url)
    expect(oferta).toMatchObject({
      codigoExterno: "3005574",
      nome: "Leite Fermentado Yakult 40 com 6 Unidades",
      precoCentavos: 1499,
      tamanhoPagina: "80g com 6 Unidades",
    })
  })

  it("devolve nulo quando o layout muda e some o preço", () => {
    expect(
      extrairOfertaPagueMenos(
        fixture("pague-menos-sem-preco.html"),
        "https://www.superpaguemenos.com.br/farinha/p",
      ),
    ).toBeNull()
  })
})
