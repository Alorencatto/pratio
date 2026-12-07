import { describe, expect, it } from "vitest"

import { criarPdfDeEtiquetas, type ConteudoEtiqueta } from "./etiqueta-colorida"

const conteudo: ConteudoEtiqueta = {
  negocio: "Cozinha Exemplo",
  produto: "Arroz, feijão e frango desfiado",
  peso: 400,
  blocos: [{ texto: "Fab: 10/12/2026 · Val: 13/12/2026", tamanho: 10, negrito: true }],
  desenharTabela: (_doc, y) => y,
  rodape: "Valores estimados.",
}

describe("PDF de etiquetas", () => {
  it("mantém as datas e a largura de 80 mm em todas as cópias", () => {
    const doc = criarPdfDeEtiquetas([conteudo, conteudo], { cor: "#111122", logo: null })
    expect(doc.getNumberOfPages()).toBe(2)
    for (const numero of [1, 2]) {
      doc.setPage(numero)
      expect(doc.internal.pageSize.getWidth()).toBeCloseTo(80)
    }
    expect(doc.output().match(/Fab: 10\/12\/2026 · Val: 13\/12\/2026/g)).toHaveLength(2)
  })
})
