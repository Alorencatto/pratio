import { describe, expect, it } from "vitest"

import { renderToStaticMarkup } from "react-dom/server"
import { createElement } from "react"

import { PreparoDaFichaView } from "./preparo-da-ficha"

function textoDe(html: string): string {
  return html
    .replace(/<!--.*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

describe("PreparoDaFichaView (#194)", () => {
  it("esconde a seção inteira quando não há preparo preenchido", () => {
    expect(renderToStaticMarkup(createElement(PreparoDaFichaView, { preparos: [] }))).toBe("")
  })

  it("mostra nome, tempo e modo de preparo preenchidos", () => {
    const html = renderToStaticMarkup(
      createElement(PreparoDaFichaView, {
        preparos: [
          { receitaId: "massa", nome: "Massa", modoPreparo: "Misture tudo.\nAsse por 30 min.", tempoPreparoMin: 40 },
          { receitaId: "cobertura", nome: "Cobertura", modoPreparo: null, tempoPreparoMin: 10 },
        ],
      }),
    )
    const texto = textoDe(html)

    expect(texto).toContain("Modo de preparo")
    expect(texto).toContain("Massa")
    expect(texto).toContain("Tempo de preparo: 40 min")
    expect(texto).toContain("Misture tudo.")
    expect(texto).toContain("Asse por 30 min.")
    expect(texto).toContain("Cobertura")
    expect(texto).toContain("Tempo de preparo: 10 min")
    expect(html).toContain("whitespace-pre-line")
  })
})
