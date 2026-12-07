import { jsPDF } from "jspdf"

import { paginarEtiquetaDoPedido } from "@/lib/domain/etiqueta-do-pedido"
import type { MarcaEtiqueta } from "./etiqueta-colorida"

export type FormatoEtiquetaPedido = "termica" | "a4"
type Conteudo = { numero: number; linhas: string[] }
const LARGURA = 80
const ALTURA = 80
const POR_FOLHA = 6

export function prepararEtiquetasDePedido(pedidos: Conteudo[]) {
  const medidor = new jsPDF({ unit: "mm" })
  medidor.setFont("helvetica", "normal")
  medidor.setFontSize(9)
  return pedidos.flatMap(({ numero, linhas }) => {
    const partes = paginarEtiquetaDoPedido(linhas, (texto) => medidor.splitTextToSize(texto, 70), 12)
    return partes.map((parte, indice) => ({
      titulo: `Pedido #${numero}${partes.length > 1 ? ` · ${indice + 1}/${partes.length}` : ""}`,
      linhas: parte,
    }))
  })
}

export function desenharPdfDasEtiquetasDePedido(
  etiquetas: ReturnType<typeof prepararEtiquetasDePedido>,
  negocio: string,
  marca: MarcaEtiqueta,
  formato: FormatoEtiquetaPedido,
) {
  const a4 = formato === "a4"
  const papel: string | [number, number] = a4 ? "a4" : [LARGURA, ALTURA]
  const doc = new jsPDF({ unit: "mm", format: papel })
  for (const [indice, etiqueta] of etiquetas.entries()) {
    const posicao = a4 ? indice % POR_FOLHA : 0
    if (indice && posicao === 0) doc.addPage(papel, "portrait")
    const x = a4 ? 20 + (posicao % 2) * 90 : 0
    const y = a4 ? 20 + Math.floor(posicao / 2) * 88 : 0
    if (a4) {
      doc.setLineDashPattern([1, 1], 0)
      doc.rect(x, y, LARGURA, ALTURA)
      doc.setLineDashPattern([], 0)
    }
    doc.setFillColor(marca.cor)
    doc.rect(x + 5, y + 4, 70, 1, "F")
    const logo = marca.logo
    if (logo) {
      const escala = Math.min(15 / logo.largura, 11 / logo.altura)
      doc.addImage(logo.bytes, "PNG", x + 60, y + 7, logo.largura * escala, logo.altura * escala)
    }
    doc.setFont("helvetica", "bold")
    doc.setFontSize(8)
    doc.text(doc.splitTextToSize(negocio, 52).slice(0, 2), x + 5, y + 10)
    doc.setFontSize(12)
    doc.text(etiqueta.titulo, x + 5, y + 22)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(9)
    etiqueta.linhas.forEach((linha, i) => doc.text(linha, x + 5, y + 28 + i * 4))
  }
  return doc.output("arraybuffer")
}
