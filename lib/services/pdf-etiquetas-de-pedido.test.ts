import { expect, it } from "vitest"

import { desenharPdfDasEtiquetasDePedido, prepararEtiquetasDePedido } from "./pdf-etiquetas-de-pedido"

it("quebra nomes extensos, numera continuações e distribui os dois formatos", () => {
  const linhas = Array.from({ length: 14 }, (_, i) => `1 × Item ${i}: ${"produto artesanal ".repeat(6)}`)
  const etiquetas = prepararEtiquetasDePedido([{ numero: 42, linhas }])
  expect(etiquetas.length).toBeGreaterThan(1)
  expect(etiquetas[0]?.titulo).toBe(`Pedido #42 · 1/${etiquetas.length}`)
  expect(etiquetas.flatMap((etiqueta) => etiqueta.linhas).join(" ")).toContain("Item 13")
  const amostra = Array.from({ length: 7 }, () => etiquetas[0])
  const marca = { cor: "#16A34A", logo: null }
  const termica = Buffer.from(desenharPdfDasEtiquetasDePedido(amostra, "Cozinha", marca, "termica")).toString("latin1")
  const a4 = Buffer.from(desenharPdfDasEtiquetasDePedido(amostra, "Cozinha", marca, "a4")).toString("latin1")
  expect(termica).toContain("/Count 7")
  expect(termica).toMatch(/MediaBox \[0 0 226\.77\d+ 226\.77/)
  expect(a4).toContain("/Count 2")
  expect(Number(a4.match(/MediaBox \[0 0 ([\d.]+)/)?.[1])).toBeCloseTo(595.28)
})
