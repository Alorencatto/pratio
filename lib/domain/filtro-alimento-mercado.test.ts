import { describe, expect, it } from "vitest"

import { alimentosDaListaTexto, textoCorrespondeAosAlimentos, unirAlimentos } from "./filtro-alimento-mercado"

describe("textoCorrespondeAosAlimentos", () => {
  it("aceita o produto quando o nome cobre o alimento pedido", () => {
    expect(textoCorrespondeAosAlimentos("Farinha de trigo Dona Benta 1kg", ["farinha de trigo"])).toBe(true)
    expect(textoCorrespondeAosAlimentos("https://loja.local/farinha-de-trigo-1kg/p", ["farinha de trigo"])).toBe(true)
  })

  it("recusa produto de outro alimento e aceita qualquer item da lista", () => {
    expect(textoCorrespondeAosAlimentos("Açúcar cristal 1kg", ["farinha de trigo"])).toBe(false)
    expect(textoCorrespondeAosAlimentos("Açúcar cristal 1kg", ["farinha de trigo", "açúcar"])).toBe(true)
  })

  it("recusa farinha láctea e biscoito quando o pedido é farinha de trigo", () => {
    expect(textoCorrespondeAosAlimentos("Farinha Láctea Nestlé Tradicional 210g", ["farinha de trigo"])).toBe(false)
    expect(
      textoCorrespondeAosAlimentos(
        "https://www.superpaguemenos.com.br/biscoito-de-maizena-marilan-com-farinha-lactea-300g/p",
        ["farinha de trigo"],
      ),
    ).toBe(false)
    expect(
      textoCorrespondeAosAlimentos("https://www.tendaatacado.com.br/produto/biscoito-com-farinha-lactea-mini-300g", [
        "farinha de trigo",
      ]),
    ).toBe(false)
  })
})

describe("alimentosDaListaTexto", () => {
  it("lê um alimento por linha e ignora comentário", () => {
    expect(alimentosDaListaTexto("farinha\n\n# nota\naçúcar\n")).toEqual(["farinha", "açúcar"])
  })
})

describe("unirAlimentos", () => {
  it("remove repetição sem diferenciar acento", () => {
    expect(unirAlimentos(["Farinha"], ["farinha", "açúcar"])).toEqual(["Farinha", "açúcar"])
  })
})
