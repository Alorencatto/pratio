import { obterValidadeParaEtiqueta } from "./consulta-de-lotes"
import { jsPDF } from "jspdf"
import autoTable, { type CellDef } from "jspdf-autotable"

import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { montarPrazoDaEtiqueta, validarDataFabricacao } from "@/lib/domain/prazo-da-etiqueta"
import type { EntradaRotulagem } from "@/lib/domain/rotulagem"
import { ErroDeNegocio } from "@/lib/http/erros"
import { normalizarHex } from "@/lib/domain/cor"
import { acrescentarEtiquetaColorida, criarEtiquetaColorida } from "@/lib/services/etiqueta-colorida"
import {
  alertasFrontais,
  carregarDados,
  linhasNutricao,
  textoAlergenicos,
  VERSAO_CHECKLIST,
  type FormatoEtiqueta as FormatoEtiquetaBase,
} from "@/lib/services/rotulagem"
import { lerLogoParaPdf } from "@/lib/storage/logos"

export type FormatoEtiqueta = FormatoEtiquetaBase

export function desenharEtiqueta(
  doc: jsPDF,
  dados: Awaited<ReturnType<typeof carregarDados>>,
  prazoDestaque?: string | null,
) {
  doc.setTextColor(0)
  doc.setFontSize(11)
  doc.setFont("helvetica", "bold")
  doc.text(dados.produto.nome, 5, 9, { maxWidth: 70 })
  let y = 16
  if (prazoDestaque) {
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    const linhas: string[] = doc.splitTextToSize(prazoDestaque, 70)
    doc.text(linhas, 5, y)
    y += doc.getTextDimensions(prazoDestaque, { maxWidth: 70 }).h + 2
  }
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  doc.text(dados.produto.tenant.nome, 5, y, { maxWidth: 70 })
  y += 5
  doc.text(`Produtor: ${dados.produto.tenant.documento ?? "identificação informada no cadastro"}`, 5, y, { maxWidth: 70 })
  y += 7
  doc.text(`Peso líquido: ${dados.entrada.produto.pesoLiquidoG} g`, 5, y)
  doc.text(`Porção: ${dados.entrada.produto.porcaoQuantidade} ${dados.entrada.produto.porcaoUnidade}`, 5, y + 5)
  doc.text(`Porções/embalagem: ${dados.entrada.produto.porcoesPorEmbalagem}`, 5, y + 10)
  y += 17
  doc.text(`Ingredientes: ${dados.ingredientes.join(", ")}`, 5, y, { maxWidth: 70 })
  y += 7
  doc.text(`ALÉRGICOS: ${textoAlergenicos(dados.alergenicos)}`, 5, y, { maxWidth: 70 })
  y += 8
  const alertas = alertasFrontais(dados.calculo, dados.entrada.produto.porcaoUnidade === "ML" ? "ML" : "G")
  if (alertas.length) {
    doc.setFontSize(9)
    doc.text(`ALTO EM: ${alertas.join(", ")}`, 15, y)
    y += 7
  }
  const fim = desenharTabelaDaEtiqueta(doc, dados, y, 235, {
    subcabecalho: subcabecalhoNutricional(dados.entrada.produto),
    comRodape: true,
  })
  void fim
}

function desenharTabelaDaEtiqueta(
  doc: jsPDF,
  dados: Awaited<ReturnType<typeof carregarDados>>,
  y: number,
  fundo: number | [number, number, number],
  opcoes?: { largura?: number; margem?: number; comRodape?: boolean; subcabecalho?: string | null },
) {
  const margem = opcoes?.margem ?? 5
  const largura = opcoes?.largura ?? 70
  doc.setFont("helvetica", "bold")
  doc.setFontSize(8)
  doc.setTextColor(30, 30, 30)
  doc.text("INFORMAÇÃO NUTRICIONAL", 40, y, { align: "center", baseline: "top" })
  y += 4
  if (opcoes?.subcabecalho) {
    doc.setFont("helvetica", "normal")
    doc.setFontSize(6)
    doc.text(opcoes.subcabecalho, 40, y, { align: "center", baseline: "top" })
    y += 3.5
  }
  const fill = Array.isArray(fundo) ? fundo : [fundo, fundo, fundo] as [number, number, number]
  autoTable(doc, {
    startY: y,
    head: [["Nutriente", "100 g", "Porção", "%VD*"]],
    body: linhasNutricao(dados.calculo) as CellDef[][],
    theme: "grid",
    margin: { left: margem, right: margem },
    tableWidth: largura,
    columnStyles: { 0: { cellWidth: largura * 0.4 }, 1: { cellWidth: largura * 0.22 }, 2: { cellWidth: largura * 0.22 }, 3: { cellWidth: largura * 0.16 } },
    styles: { fontSize: 5.5, cellPadding: 0.8, textColor: 0, lineColor: 60, lineWidth: 0.1 },
    headStyles: { fillColor: fill, textColor: 0, fontStyle: "bold", halign: "center" },
  })
  const fim = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60
  if (opcoes?.comRodape) {
    doc.setFontSize(7)
    doc.setFont("helvetica", "normal")
    doc.setTextColor(40, 40, 40)
    doc.text(textoRodapeEtiqueta(), margem, fim + 6, { maxWidth: largura })
  }
  return fim
}

function textoRodapeEtiqueta() {
  return "* Percentual de valores diários com base em uma dieta de 2.000 kcal. Valores estimados. O produtor é responsável pela revisão do rótulo."
}

function subcabecalhoNutricional(produto: EntradaRotulagem["produto"]) {
  const porcoes = produto.porcoesPorEmbalagem ?? "—"
  const porcao = produto.porcaoQuantidade !== null && produto.porcaoQuantidade !== undefined
    ? `${produto.porcaoQuantidade} ${(produto.porcaoUnidade ?? "g").toLowerCase()}${produto.medidaCaseira ? ` (${produto.medidaCaseira})` : ""}`
    : "—"
  return `Porções por embalagem: ${porcoes} | Porção: ${porcao}`
}

async function resolverPrazoDaEtiqueta(
  tenantId: string,
  produtoId: string,
  dados: Awaited<ReturnType<typeof carregarDados>>,
  loteId?: string,
  dataFabricacao?: string,
) {
  const lote = loteId === undefined ? undefined : await obterValidadeParaEtiqueta(tenantId, produtoId, loteId)
  const bloqueios = dados.prontidao.bloqueios.filter((bloqueio) => !lote || bloqueio.codigo !== "VALIDADE_AUSENTE")
  if (bloqueios.length) {
    throw new ErroDeNegocio(422, "ETIQUETA_NAO_PRONTA", "A etiqueta não pode ser gerada enquanto houver requisitos pendentes.", { details: bloqueios })
  }
  const hoje = hojeNoFuso(dados.produto.tenant.timezone)
  if (lote) {
    return montarPrazoDaEtiqueta({
      validadeDoLote: lote.validade,
      codigoLote: lote.codigo,
      dataFabricacao: lote.fabricacao,
    })
  }
  const fab = validarDataFabricacao(dataFabricacao ?? hoje, hoje)
  if (!fab.ok) throw new ErroDeNegocio(422, "FABRICACAO_INVALIDA", fab.mensagem)
  if (!dados.entrada.produto.validadeDias && dados.entrada.produto.validadeDias !== 0) {
    throw new ErroDeNegocio(422, "VALIDADE_AUSENTE", "Informe a validade do produto.")
  }
  return montarPrazoDaEtiqueta({
    dataFabricacao: fab.data,
    validadeDias: dados.entrada.produto.validadeDias,
  })
}

async function montarPaginaComMarca(
  tenantId: string,
  dados: Awaited<ReturnType<typeof carregarDados>>,
  prazoDestaque: string | null,
  pb: boolean,
) {
  const produto = dados.entrada.produto
  const alertas = alertasFrontais(dados.calculo, produto.porcaoUnidade === "ML" ? "ML" : "G")
  let logo = null as Awaited<ReturnType<typeof lerLogoParaPdf>>
  let avisoLogo = false
  try {
    logo = await lerLogoParaPdf(tenantId, dados.produto.tenant.logoChave, dados.produto.tenant.logoUrl)
  } catch {
    avisoLogo = true
  }
  if ((dados.produto.tenant.logoChave || dados.produto.tenant.logoUrl) && !logo) avisoLogo = true
  const porcaoTexto = [
    produto.porcaoQuantidade !== null && produto.porcaoQuantidade !== undefined ? `${produto.porcaoQuantidade} ${(produto.porcaoUnidade ?? "g").toLowerCase()}` : null,
    produto.medidaCaseira ? `(${produto.medidaCaseira})` : null,
  ].filter(Boolean).join(" ") || "—"
  const cor = normalizarHex(dados.produto.tenant.corPrimaria ?? "") ?? "#1E3A5F"
  const rgb = (() => {
    const limpo = cor.replace("#", "")
    const n = Number.parseInt(limpo.length === 3 ? limpo.split("").map((c) => c + c).join("") : limpo, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as [number, number, number]
  })()
  const fundoCabeca = pb ? [220, 220, 220] as [number, number, number] : [
    Math.min(255, Math.round(rgb[0] + (255 - rgb[0]) * 0.85)),
    Math.min(255, Math.round(rgb[1] + (255 - rgb[1]) * 0.85)),
    Math.min(255, Math.round(rgb[2] + (255 - rgb[2]) * 0.85)),
  ] as [number, number, number]

  return {
    conteudo: {
      negocio: dados.produto.tenant.nome,
      produto: dados.produto.nome,
      peso: produto.pesoLiquidoG,
      porcaoTexto,
      porcoesPorEmbalagem: produto.porcoesPorEmbalagem,
      prazoDestaque,
      ingredientes: dados.ingredientes.join(", "),
      alergenicos: textoAlergenicos(dados.alergenicos),
      alertasAltoEm: alertas.length ? alertas.join(", ") : null,
      documento: dados.produto.tenant.documento,
      avisoLogo,
      desenharTabela: (pdf: jsPDF, y: number, larguraUtil: number) => desenharTabelaDaEtiqueta(pdf, dados, y, fundoCabeca, {
        largura: larguraUtil,
        margem: 4,
        subcabecalho: subcabecalhoNutricional(produto),
        comRodape: false,
      }),
      rodape: textoRodapeEtiqueta(),
      checklist: VERSAO_CHECKLIST,
    },
    marca: {
      cor,
      logo,
      pb,
    },
  }
}

export async function gerarEtiquetaPdf(
  tenantId: string,
  produtoId: string,
  formato: FormatoEtiqueta = "colorida",
  quantidade = 1,
  loteId?: string,
  dataFabricacao?: string,
) {
  const dados = await carregarDados(tenantId, produtoId)
  const prazo = await resolverPrazoDaEtiqueta(tenantId, produtoId, dados, loteId, dataFabricacao)
  const comMarca = formato === "colorida" || formato === "pb"

  if (comMarca) {
    const pagina = await montarPaginaComMarca(tenantId, dados, prazo.destaque || null, formato === "pb")
    const doc = criarEtiquetaColorida(pagina.conteudo, pagina.marca, quantidade)
    const sufixo = formato === "colorida" ? "-colorida" : "-pb"
    return { nomeDoArquivo: `etiqueta-${dados.produto.id}${sufixo}.pdf`, pdf: new Uint8Array(doc.output("arraybuffer")) }
  }

  const doc = new jsPDF({ unit: "mm", format: [80, 180] })
  for (let indice = 0; indice < quantidade; indice++) {
    if (indice > 0) doc.addPage([80, 180], "portrait")
    desenharEtiqueta(doc, dados, prazo.destaque || null)
  }
  return { nomeDoArquivo: `etiqueta-${dados.produto.id}.pdf`, pdf: new Uint8Array(doc.output("arraybuffer")) }
}

/** Acrescenta uma etiqueta (com marca ou térmica) a um PDF multipágina do cardápio. */
export async function acrescentarEtiquetaAoPdf(
  doc: jsPDF | null,
  tenantId: string,
  produtoId: string,
  formato: FormatoEtiqueta,
  dataFabricacao?: string,
): Promise<jsPDF> {
  const dados = await carregarDados(tenantId, produtoId)
  const prazo = await resolverPrazoDaEtiqueta(tenantId, produtoId, dados, undefined, dataFabricacao)
  if (formato === "colorida" || formato === "pb") {
    const pagina = await montarPaginaComMarca(tenantId, dados, prazo.destaque || null, formato === "pb")
    return acrescentarEtiquetaColorida(doc, pagina.conteudo, pagina.marca)
  }
  const termico = doc ?? new jsPDF({ unit: "mm", format: [80, 180] })
  if (doc) termico.addPage([80, 180], "portrait")
  desenharEtiqueta(termico, dados, prazo.destaque || null)
  return termico
}

/** Resolve o formato padrão: com logo → colorida; sem logo → térmica (#163). */
export function formatoPadraoDaEtiqueta(temLogo: boolean): FormatoEtiqueta {
  return temLogo ? "colorida" : "termica"
}

export function fabricacaoPadraoDoTenant(timezone: string): ISODateString {
  return hojeNoFuso(timezone)
}
