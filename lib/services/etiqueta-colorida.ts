import { jsPDF } from "jspdf"

import type { lerLogoParaPdf } from "@/lib/storage/logos"

/** Conteúdo estruturado no layout da referência (#163). */
export interface ConteudoEtiqueta {
  negocio: string
  produto: string
  peso: number | null
  /** Ex.: "400 g (1 marmita)" */
  porcaoTexto: string
  porcoesPorEmbalagem: number | null
  /** Bloco Fab/Val/Lote (#160). */
  prazoDestaque?: string | null
  ingredientes: string
  alergenicos: string
  alertasAltoEm?: string | null
  documento: string | null
  avisoLogo?: boolean
  desenharTabela: (doc: jsPDF, y: number, larguraUtil: number) => number
  rodape: string
  checklist: string
}

type MarcaEtiqueta = {
  cor: string
  logo: Awaited<ReturnType<typeof lerLogoParaPdf>>
  /** Preto e branco para térmica (#163). */
  pb?: boolean
}

const MARGEM = 4
const LARGURA = 80

function hexParaRgb(hex: string): [number, number, number] {
  const limpo = hex.replace("#", "")
  const n = Number.parseInt(limpo.length === 3 ? limpo.split("").map((c) => c + c).join("") : limpo, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function misturar(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

function textoCentralizado(doc: jsPDF, texto: string, y: number, tamanho: number, negrito = false, maxWidth = 68) {
  doc.setFont("helvetica", negrito ? "bold" : "normal")
  doc.setFontSize(tamanho)
  const linhas: string[] = doc.splitTextToSize(texto, maxWidth)
  doc.text(linhas, LARGURA / 2, y, { align: "center", baseline: "top" })
  return y + doc.getTextDimensions(texto, { maxWidth }).h + 1.5
}

function iconeBalanca(doc: jsPDF, x: number, y: number, cor: [number, number, number]) {
  doc.setDrawColor(cor[0], cor[1], cor[2])
  doc.setLineWidth(0.35)
  doc.line(x, y + 2.2, x + 4, y + 2.2)
  doc.line(x + 2, y, x + 2, y + 2.2)
  doc.line(x + 0.4, y + 2.2, x + 1.2, y + 3.4)
  doc.line(x + 3.6, y + 2.2, x + 2.8, y + 3.4)
  doc.circle(x + 1.2, y + 3.6, 0.55, "S")
  doc.circle(x + 2.8, y + 3.6, 0.55, "S")
}

function iconeTigela(doc: jsPDF, x: number, y: number, cor: [number, number, number]) {
  doc.setDrawColor(cor[0], cor[1], cor[2])
  doc.setLineWidth(0.35)
  doc.line(x + 0.5, y + 1.2, x + 3.5, y + 1.2)
  doc.line(x + 0.5, y + 1.2, x + 0.9, y + 3.2)
  doc.line(x + 3.5, y + 1.2, x + 3.1, y + 3.2)
  doc.line(x + 0.9, y + 3.2, x + 3.1, y + 3.2)
  doc.line(x + 1.4, y, x + 1.4, y + 0.9)
  doc.line(x + 2.6, y, x + 2.6, y + 0.9)
}

function iconeAlerta(doc: jsPDF, x: number, y: number, cor: [number, number, number]) {
  doc.setDrawColor(cor[0], cor[1], cor[2])
  doc.setFillColor(cor[0], cor[1], cor[2])
  doc.setLineWidth(0.3)
  doc.triangle(x + 2, y, x, y + 3.6, x + 4, y + 3.6, "S")
  doc.setFont("helvetica", "bold")
  doc.setFontSize(6)
  doc.setTextColor(cor[0], cor[1], cor[2])
  doc.text("!", x + 2, y + 2.7, { align: "center" })
}

function linhaComIcone(
  doc: jsPDF,
  y: number,
  texto: string,
  desenharIcone: (doc: jsPDF, x: number, y: number, cor: [number, number, number]) => void,
  cor: [number, number, number],
) {
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  doc.setTextColor(cor[0], cor[1], cor[2])
  const larguraTexto = doc.getTextWidth(texto)
  const total = 5 + 1.5 + larguraTexto
  const inicio = (LARGURA - total) / 2
  desenharIcone(doc, inicio, y, cor)
  doc.text(texto, inicio + 5.5, y + 0.4, { baseline: "top" })
  return y + 5
}

function desenharConteudo(
  doc: jsPDF,
  conteudo: ConteudoEtiqueta,
  marca: MarcaEtiqueta,
  medir: boolean,
): number {
  const primaria = marca.pb ? [45, 45, 45] as [number, number, number] : hexParaRgb(marca.cor)
  const titulo = marca.pb ? [25, 25, 25] as [number, number, number] : misturar(primaria, [20, 30, 60], 0.35)
  const bege = marca.pb ? [235, 235, 235] as [number, number, number] : misturar(primaria, [255, 248, 235], 0.88)
  const bordaBege = marca.pb ? [120, 120, 120] as [number, number, number] : misturar(primaria, [180, 140, 80], 0.55)
  const util = LARGURA - MARGEM * 2

  let y = 6

  // Logo centralizado (ou nome da marca).
  const logo = marca.logo
  if (logo) {
    const max = 18
    const escala = Math.min(max / logo.largura, max / logo.altura)
    const w = logo.largura * escala
    const h = logo.altura * escala
    if (!medir) {
      // Base64: jsPDF no Node costuma falhar com Buffer/Uint8Array cru.
      const base64 = Buffer.from(logo.bytes).toString("base64")
      doc.addImage(base64, "PNG", (LARGURA - w) / 2, y, w, h)
    }
    y += h + 2
  } else {
    doc.setTextColor(titulo[0], titulo[1], titulo[2])
    y = textoCentralizado(doc, conteudo.negocio, y, 11, true)
  }
  if (conteudo.avisoLogo) {
    doc.setTextColor(90, 90, 90)
    y = textoCentralizado(doc, "Logo indisponível", y, 6, false)
  }

  // Nome do produto.
  doc.setTextColor(titulo[0], titulo[1], titulo[2])
  y = textoCentralizado(doc, conteudo.produto, y + 1, 12, true, 70)

  // Fab/Val em destaque (#160).
  if (conteudo.prazoDestaque) {
    doc.setTextColor(titulo[0], titulo[1], titulo[2])
    y = textoCentralizado(doc, conteudo.prazoDestaque, y, 9, true, 70)
  }

  // Peso e porção com ícones.
  if (conteudo.peso !== null && conteudo.peso !== undefined) {
    y = linhaComIcone(doc, y + 0.5, `Peso líquido: ${conteudo.peso} g`, iconeBalanca, titulo)
  }
  y = linhaComIcone(doc, y, `Porção: ${conteudo.porcaoTexto}`, iconeTigela, titulo)

  // Caixa de ingredientes + alergênicos.
  const textoIng = `Ingredientes: ${conteudo.ingredientes}`
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  const linhasIng: string[] = doc.splitTextToSize(textoIng, util - 4)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(7)
  const linhasAlg: string[] = doc.splitTextToSize(`ALÉRGICOS: ${conteudo.alergenicos}`, util - 10)
  const alturaAlg = 5 + doc.getTextDimensions(`ALÉRGICOS: ${conteudo.alergenicos}`, { maxWidth: util - 10 }).h
  const alturaIng = doc.getTextDimensions(textoIng, { maxWidth: util - 4 }).h
  const alturaCaixa = 3 + alturaIng + 2 + alturaAlg + 3

  doc.setFillColor(bege[0], bege[1], bege[2])
  doc.setDrawColor(bordaBege[0], bordaBege[1], bordaBege[2])
  doc.setLineWidth(0.35)
  doc.roundedRect(MARGEM, y, util, alturaCaixa, 1.5, 1.5, "FD")

  let yCaixa = y + 2.5
  doc.setTextColor(40, 40, 40)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  doc.text(linhasIng, MARGEM + 2, yCaixa, { baseline: "top" })
  yCaixa += alturaIng + 2

  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(bordaBege[0], bordaBege[1], bordaBege[2])
  doc.roundedRect(MARGEM + 1.5, yCaixa, util - 3, alturaAlg, 1, 1, "FD")
  iconeAlerta(doc, MARGEM + 2.5, yCaixa + 0.8, titulo)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(7)
  doc.setTextColor(titulo[0], titulo[1], titulo[2])
  doc.text(linhasAlg, MARGEM + 8, yCaixa + 1.2, { baseline: "top" })
  y = y + alturaCaixa + 3

  if (conteudo.alertasAltoEm) {
    doc.setTextColor(160, 40, 40)
    y = textoCentralizado(doc, `ALTO EM: ${conteudo.alertasAltoEm}`, y, 8, true, 70)
  }

  // Tabela nutricional (subcabeçalho no desenharTabela).
  const fimTabela = conteudo.desenharTabela(doc, y, util)

  // Rodapé: validade/produtor | consuma fresco.
  let yRodape = fimTabela + 3
  doc.setTextColor(titulo[0], titulo[1], titulo[2])
  doc.setFont("helvetica", "bold")
  doc.setFontSize(7)
  const validadeCurta = conteudo.prazoDestaque?.includes("Val:")
    ? conteudo.prazoDestaque.split(" · ").find((p) => p.startsWith("Val:")) ?? conteudo.prazoDestaque
    : conteudo.prazoDestaque
  if (validadeCurta) doc.text(validadeCurta, MARGEM + 1, yRodape, { baseline: "top" })
  doc.setFont("helvetica", "normal")
  doc.setFontSize(6.5)
  doc.text("Consuma fresco", LARGURA - MARGEM - 1, yRodape, { align: "right", baseline: "top" })
  yRodape += 4
  if (conteudo.documento) {
    doc.setFont("helvetica", "normal")
    doc.setFontSize(6.5)
    doc.text(`Produtor: ${conteudo.documento}`, MARGEM + 1, yRodape, { baseline: "top" })
  }
  doc.setFont("helvetica", "italic")
  doc.text("Aquecer no micro-ondas", LARGURA - MARGEM - 1, yRodape, { align: "right", baseline: "top" })
  yRodape += 5

  doc.setFont("helvetica", "normal")
  doc.setFontSize(5.5)
  doc.setTextColor(70, 70, 70)
  const linhasRodape: string[] = doc.splitTextToSize(conteudo.rodape, util)
  doc.text(linhasRodape, MARGEM + 1, yRodape, { baseline: "top" })
  yRodape += doc.getTextDimensions(conteudo.rodape, { maxWidth: util }).h + 2

  doc.setFontSize(5)
  doc.setTextColor(bordaBege[0], bordaBege[1], bordaBege[2])
  doc.text(conteudo.checklist.replaceAll("_", "-"), LARGURA / 2, yRodape, { align: "center", baseline: "top" })
  yRodape += 4

  const alturaFinal = Math.max(80, Math.ceil(yRodape + 2))
  if (!medir) {
    doc.setDrawColor(bordaBege[0], bordaBege[1], bordaBege[2])
    doc.setLineWidth(0.6)
    doc.roundedRect(2, 2, LARGURA - 4, alturaFinal - 4, 2.8, 2.8, "S")
  }
  return alturaFinal
}

function medirAltura(conteudo: ConteudoEtiqueta, marca: MarcaEtiqueta): number {
  const medidor = new jsPDF({ unit: "mm", format: [80, 4000] })
  return Math.max(80, Math.ceil(desenharConteudo(medidor, conteudo, marca, true)))
}

/** Cria PDF colorido (ou P&B) com N cópias do mesmo conteúdo. */
export function criarEtiquetaColorida(conteudo: ConteudoEtiqueta, marca: MarcaEtiqueta, quantidade = 1) {
  const altura = medirAltura(conteudo, marca)
  const doc = new jsPDF({ unit: "mm", format: [80, altura] })
  for (let indice = 0; indice < quantidade; indice++) {
    if (indice > 0) doc.addPage([80, altura], "portrait")
    desenharConteudo(doc, conteudo, marca, false)
  }
  return doc
}

/**
 * Acrescenta uma página colorida a um doc existente (ou cria o primeiro).
 * Usado no lote do cardápio (#163) para manter a marca em cada item.
 */
export function acrescentarEtiquetaColorida(
  doc: jsPDF | null,
  conteudo: ConteudoEtiqueta,
  marca: MarcaEtiqueta,
): jsPDF {
  const altura = medirAltura(conteudo, marca)
  if (!doc) {
    const novo = new jsPDF({ unit: "mm", format: [80, altura] })
    desenharConteudo(novo, conteudo, marca, false)
    return novo
  }
  doc.addPage([80, altura], "portrait")
  desenharConteudo(doc, conteudo, marca, false)
  return doc
}
