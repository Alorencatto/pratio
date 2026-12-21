import { describe, expect, it } from "vitest"

import { extrairTamanhoDoPacote, unidadesDeclaradasNoNome } from "./tamanho-pacote-mercado"

describe("extrairTamanhoDoPacote", () => {
  it("lê kg, g, litro e unidade no nome", () => {
    expect(extrairTamanhoDoPacote("Arroz Tipo 1 Camil Pacote 5kg")).toMatchObject({
      quantidadeBase: 5000,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Fermento em Pó Químico Nita 2kg")).toMatchObject({
      quantidadeBase: 2000,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Óleo De Soja Liza Pet 900ml")).toMatchObject({
      quantidadeBase: 900,
      unidadeBase: "ML",
    })
    expect(extrairTamanhoDoPacote("Leite Longa Vida Parmalat Integral 1l")).toMatchObject({
      quantidadeBase: 1000,
      unidadeBase: "ML",
    })
  })

  it("multiplica multipack por unidade e aceita x", () => {
    expect(extrairTamanhoDoPacote("Creme Dental Sendodyne Rápido Alívio 90g com 3 Unidades")).toMatchObject({
      quantidadeBase: 270,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Pack Refrigerante Coca-cola Original 350ml com 6 Unidades")).toMatchObject({
      quantidadeBase: 2100,
      unidadeBase: "ML",
    })
    expect(extrairTamanhoDoPacote("Refrigerante Guaraná Antarctica 1l com 2 Unidades")).toMatchObject({
      quantidadeBase: 2000,
      unidadeBase: "ML",
    })
    expect(extrairTamanhoDoPacote("Refrigerante Lata 350ml x 6")).toMatchObject({
      quantidadeBase: 2100,
      unidadeBase: "ML",
    })
    expect(extrairTamanhoDoPacote("6 x 350ml Refrigerante")).toMatchObject({
      quantidadeBase: 2100,
      unidadeBase: "ML",
    })
  })

  it("soma pacotes com + e usa peso drenado quando informado", () => {
    expect(extrairTamanhoDoPacote("Pack Refrigerante Coca-cola Original 2l + Fanta Guaraná 2l")).toMatchObject({
      quantidadeBase: 4000,
      unidadeBase: "ML",
    })
    expect(extrairTamanhoDoPacote("Pêssego em Calda 470g (peso drenado 250g)")).toMatchObject({
      quantidadeBase: 250,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Atum Ralado Peso Líquido: 170 g")).toMatchObject({
      quantidadeBase: 170,
      unidadeBase: "G",
    })
  })

  it("lê pct sem unidade clara, milhar e decimal brasileiro", () => {
    expect(extrairTamanhoDoPacote("Feijão Carioca Camil Pct 500")).toMatchObject({
      quantidadeBase: 500,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Farinha Panko Orquídea 1,00 kg")).toMatchObject({
      quantidadeBase: 1000,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Açúcar 1.000 g")).toMatchObject({
      quantidadeBase: 1000,
      unidadeBase: "G",
    })
  })

  it("mantém contagem de unidades quando não há massa ou volume", () => {
    expect(extrairTamanhoDoPacote("Cápsula 3 Corações Café Cerrado Mineiro com 10 Unidades")).toMatchObject({
      quantidadeBase: 10,
      unidadeBase: "UN",
    })
    expect(extrairTamanhoDoPacote("Leite Fermentado Yakult 40 com 6 Unidades")).toMatchObject({
      quantidadeBase: 6,
      unidadeBase: "UN",
    })
    expect(extrairTamanhoDoPacote("Guardanapo 23,5cm X 23,5cm com 50 Unidades")).toMatchObject({
      quantidadeBase: 50,
      unidadeBase: "UN",
    })
    expect(unidadesDeclaradasNoNome("Leite Fermentado Yakult 40 com 6 Unidades")).toBe(6)
  })

  it("devolve nulo quando não há tamanho identificável", () => {
    expect(extrairTamanhoDoPacote("Alface crespa")).toBeNull()
    expect(extrairTamanhoDoPacote("Escova de Cabelo Mágica Sem Cabo Select")).toBeNull()
  })
})
