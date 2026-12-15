import { jsPDF } from "jspdf"
import autoTable, { type CellDef } from "jspdf-autotable"

import {
  agruparPorCategoria,
  agruparPorFornecedor,
  dataBrasileira,
  descreverEmbalagens,
  descreverPendentes,
  descreverPeriodo,
  dinheiro,
  formatarQuantidade,
  montarTextoDaLista,
  type AgrupamentoDaLista,
  type ListaParaExportar,
} from "@/lib/domain/lista-compras-texto"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { obterLista, type ListaDeCompras } from "@/lib/services/listas-compras"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/**
 * Compartilhamento da lista de compras (RF-508 / #199): texto para WhatsApp e PDF monocromático. A fonte
 * é sempre o snapshot persistido, já projetado por papel em `obterLista` (D50): quem não vê custo nunca
 * recebe texto nem bytes com custo. Nenhum envio automático e nenhum endpoint público.
 */

function paraExportar(lista: ListaDeCompras): ListaParaExportar {
  return {
    titulo: lista.titulo,
    versao: lista.versao,
    periodo: lista.periodo,
    incluirPendentes: lista.incluirPendentes,
    geradaEm: lista.geradaEm,
    itens: lista.itens
      .filter((item) => item.embalagens > 0)
      .map((item) => ({
        nome: item.nome,
        categoria: item.categoria,
        fornecedor: item.fornecedorPadrao,
        unidade: item.unidade as "G" | "ML" | "UN",
        quantidadeNecessaria: item.quantidadeNecessaria,
        quantidadeAComprar: item.quantidadeAComprar,
        embalagem: item.embalagem,
        embalagens: item.embalagens,
        comprado: item.comprado,
        ...("custoEstimadoCentavos" in item ? { custoEstimadoCentavos: item.custoEstimadoCentavos } : {}),
      })),
    ...("custoEstimadoCentavos" in lista ? { custoEstimadoCentavos: lista.custoEstimadoCentavos } : {}),
  }
}

export async function gerarTextoDaLista(
  tenantId: string,
  papel: PapelMembro,
  listaId: string,
  agrupamento: AgrupamentoDaLista = "categoria",
) {
  const lista = await obterLista(tenantId, papel, listaId)
  return { titulo: lista.titulo, texto: montarTextoDaLista(paraExportar(lista), agrupamento) }
}

const PRETO = 0
const CINZA_CLARO = 235
const BRANCO = 255

/** PDF só em preto, branco e cinza claro, legível em impressora comum (padrão do recibo). */
export async function gerarPdfDaLista(
  tenantId: string,
  papel: PapelMembro,
  listaId: string,
  agrupamento: AgrupamentoDaLista = "categoria",
): Promise<{ nomeDoArquivo: string; pdf: Uint8Array }> {
  const lista = await obterLista(tenantId, papel, listaId)
  const negocio = await prismaDoTenant(tenantId).tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { nome: true } })
  const dados = paraExportar(lista)
  const comCusto = dados.custoEstimadoCentavos !== undefined
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  doc.setTextColor(PRETO)
  doc.setFontSize(16)
  doc.text(negocio.nome, 15, 18)
  doc.setFontSize(12)
  doc.text(dados.titulo, 15, 26)
  doc.setFontSize(10)
  doc.text(`Período: ${descreverPeriodo(dados)} · versão ${dados.versao} · gerada em ${dataBrasileira(dados.geradaEm.slice(0, 10))}`, 15, 33)
  doc.text(`${descreverPendentes(dados)} · Necessidade planejada na data da geração.`, 15, 39)

  const colunas = ["Comprado", "Insumo", "Falta comprar", "Embalagens", ...(comCusto ? ["Custo"] : [])]
  const corpo: (string | CellDef)[][] = []
  const grupos =
    agrupamento === "fornecedor"
      ? agruparPorFornecedor(dados.itens).map((g) => ({ titulo: g.fornecedor, itens: g.itens }))
      : agruparPorCategoria(dados.itens).map((g) => ({ titulo: g.categoria, itens: g.itens }))
  for (const grupo of grupos) {
    corpo.push([{ content: grupo.titulo, colSpan: colunas.length, styles: { fontStyle: "bold", fillColor: CINZA_CLARO } }])
    for (const item of grupo.itens) {
      corpo.push([
        item.comprado ? "[x] comprado" : "[ ] pendente",
        item.nome,
        formatarQuantidade(item.quantidadeAComprar ?? item.quantidadeNecessaria, item.unidade),
        descreverEmbalagens(item),
        ...(item.custoEstimadoCentavos === undefined ? [] : [dinheiro(item.custoEstimadoCentavos)]),
      ])
    }
  }
  autoTable(doc, {
    startY: 45,
    head: [colunas],
    body: corpo,
    theme: "grid",
    styles: { fontSize: 9, textColor: PRETO, lineColor: PRETO, lineWidth: 0.1, fillColor: BRANCO },
    headStyles: { fillColor: CINZA_CLARO, textColor: PRETO, fontStyle: "bold" },
  })
  const fim = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60
  const comprados = dados.itens.filter((item) => item.comprado).length
  doc.setFontSize(10)
  doc.text(dados.itens.length ? `${comprados} de ${dados.itens.length} itens comprados` : "O estoque cobre todos os insumos desta lista.", 15, fim + 8)
  if (dados.custoEstimadoCentavos !== undefined) doc.text(`Custo estimado: ${dinheiro(dados.custoEstimadoCentavos)}`, 15, fim + 14)
  return { nomeDoArquivo: `lista-de-compras-v${dados.versao}-${dados.periodo.de}.pdf`, pdf: new Uint8Array(doc.output("arraybuffer")) }
}
