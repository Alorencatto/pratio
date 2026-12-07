import { jsPDF } from "jspdf"

import type { lerLogoParaPdf } from "@/lib/storage/logos"

export interface ConteudoEtiqueta {
  negocio: string
  produto: string
  peso: number | null
  blocos: Array<{ texto: string; tamanho: number; negrito?: boolean }>
  desenharTabela: (doc: jsPDF, y: number) => number
  rodape: string
}

export type MarcaEtiqueta = { cor: string; logo: Awaited<ReturnType<typeof lerLogoParaPdf>> }

function desenhar(doc: jsPDF, conteudo: ConteudoEtiqueta, marca: MarcaEtiqueta, medir = false) {
  let y = 7
  function bloco(texto: string, tamanho: number, negrito = false, centralizado = false) {
    doc.setFont("helvetica", negrito ? "bold" : "normal")
    doc.setFontSize(tamanho)
    const linhas: string[] = doc.splitTextToSize(texto, 70)
    doc.text(linhas, centralizado ? 40 : 5, y, {
      baseline: "top", align: centralizado ? "center" : "left",
    })
    y += doc.getTextDimensions(texto, { maxWidth: 70 }).h + 2
  }

  doc.setFillColor(marca.cor)
  for (let x = 5; x < 75; x += 10) doc.rect(x, 3, 5, 1.5, "F")
  if (marca.logo) {
    const { bytes, largura, altura } = marca.logo
    const escala = Math.min(24 / largura, 20 / altura)
    if (!medir) doc.addImage(bytes, "PNG", 40 - largura * escala / 2, y, largura * escala, altura * escala)
    y += altura * escala + 2
  }
  bloco(conteudo.negocio, 9, true, true)
  bloco(conteudo.produto, 15, true, true)
  for (const item of conteudo.blocos) bloco(item.texto, item.tamanho, item.negrito)
  if (conteudo.peso !== null) bloco(`Peso líquido: ${conteudo.peso} g`, 9, true)
  doc.setFont("helvetica", "bold")
  y = conteudo.desenharTabela(doc, y + 3) + 4
  bloco(conteudo.rodape, 8)
  return y + 4
}

export function criarPdfDeEtiquetas(conteudos: ConteudoEtiqueta[], marca: MarcaEtiqueta) {
  const alturas = new Map<ConteudoEtiqueta, number>()
  const paginas = conteudos.map((conteudo) => {
    let altura = alturas.get(conteudo)
    if (altura === undefined) {
      altura = Math.max(80, Math.ceil(desenhar(new jsPDF({ unit: "mm", format: [80, 4000] }), conteudo, marca, true)))
      alturas.set(conteudo, altura)
    }
    return { conteudo, altura }
  })
  const doc = new jsPDF({ unit: "mm", format: [80, paginas[0].altura] })
  for (const [indice, { conteudo, altura }] of paginas.entries()) {
    if (indice > 0) doc.addPage([80, altura], "portrait")
    desenhar(doc, conteudo, marca)
  }
  return doc
}
