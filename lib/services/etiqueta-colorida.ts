import { jsPDF } from "jspdf"

import type { lerLogoParaPdf } from "@/lib/storage/logos"

interface ConteudoEtiqueta {
  negocio: string
  produto: string
  peso: number | null
  blocos: Array<{ texto: string; tamanho: number; negrito?: boolean }>
  desenharTabela: (doc: jsPDF, y: number) => void
  rodape: string
}

type MarcaEtiqueta = { cor: string; logo: Awaited<ReturnType<typeof lerLogoParaPdf>> }

export function criarEtiquetaColorida(conteudo: ConteudoEtiqueta, marca: MarcaEtiqueta, quantidade = 1) {
  function desenhar(doc: jsPDF, medir = false) {
    let y = 8
    function bloco(texto: string, tamanho: number, negrito = false, x = 5) {
      doc.setFont("helvetica", negrito ? "bold" : "normal")
      doc.setFontSize(tamanho)
      const linhas: string[] = doc.splitTextToSize(texto, 75 - x)
      doc.text(linhas, x, y, { baseline: "top" })
      y += doc.getTextDimensions(texto, { maxWidth: 75 - x }).h + 2
    }
    doc.setFillColor(marca.cor)
    doc.rect(5, 4, 70, 1, "F")
    const logo = marca.logo
    if (logo && !medir) {
      const escala = Math.min(17 / logo.largura, 14 / logo.altura)
      doc.addImage(logo.bytes, "PNG", 5, y, logo.largura * escala, logo.altura * escala)
    }
    const x = logo ? 25 : 5
    bloco(conteudo.negocio, 8, true, x)
    bloco(conteudo.produto, 13, true, x)
    bloco(`Peso líquido: ${conteudo.peso} g`, 8, false, x)
    y = Math.max(y, logo ? 24 : y) + 2
    for (const item of conteudo.blocos) bloco(item.texto, item.tamanho, item.negrito)
    doc.setFont("helvetica", "bold")
    conteudo.desenharTabela(doc, y + 3)
    const tabela = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    const rodape = conteudo.rodape
    const alturaFinal = tabela.finalY + 8 + doc.getTextDimensions(rodape, { maxWidth: 70 }).h + 5
    return alturaFinal
  }
  const altura = Math.max(80, Math.ceil(desenhar(new jsPDF({ unit: "mm", format: [80, 4000] }), true)))
  const doc = new jsPDF({ unit: "mm", format: [80, altura] })
  for (let indice = 0; indice < quantidade; indice++) {
    if (indice > 0) doc.addPage([80, altura], "portrait")
    desenhar(doc)
  }
  return doc
}

