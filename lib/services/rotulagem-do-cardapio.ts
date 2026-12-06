import { jsPDF } from "jspdf"
import autoTable, { type CellDef } from "jspdf-autotable"

import { hojeNoFuso, paraDataDoBanco } from "@/lib/domain/datas"
import { intervaloDaSemana } from "@/lib/domain/pendencias-nutricionais"
import { naoEncontrado, ErroDeNegocio } from "@/lib/http/erros"
import { carregarDados, linhasNutricao, obterFichaTecnica } from "@/lib/services/rotulagem"
import {
  acrescentarEtiquetaAoPdf,
  formatoPadraoDaEtiqueta,
  gerarEtiquetaPdf,
} from "@/lib/services/rotulagem-etiqueta"
import { negocioTemLogo } from "@/lib/storage/logos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

async function produtosDoCardapio(tenantId: string, cardapioId: string) {
  const menu = await prismaDoTenant(tenantId).cardapio.findFirst({
    where: { id: cardapioId },
    select: { id: true, titulo: true, itens: { select: { produto: { select: { id: true, nome: true } } } } },
  })
  if (!menu) throw naoEncontrado("Cardápio")
  const vistos = new Set<string>()
  const produtos = []
  for (const item of menu.itens) {
    if (vistos.has(item.produto.id)) continue
    vistos.add(item.produto.id)
    produtos.push(item.produto)
  }
  return { titulo: menu.titulo, produtos }
}

export async function resumirEtiquetasDoCardapio(tenantId: string, cardapioId: string) {
  const menu = await produtosDoCardapio(tenantId, cardapioId)
  const prontas: Array<{ produtoId: string; nome: string }> = []
  const puladas: Array<{ produtoId: string; nome: string; motivos: string[] }> = []
  for (const produto of menu.produtos) {
    const dados = await carregarDados(tenantId, produto.id)
    if (dados.prontidao.pronta) prontas.push({ produtoId: produto.id, nome: produto.nome })
    else puladas.push({ produtoId: produto.id, nome: produto.nome, motivos: dados.prontidao.bloqueios.map((item) => item.mensagem) })
  }
  return { titulo: menu.titulo, prontas, puladas }
}

export async function gerarEtiquetasDoCardapio(tenantId: string, cardapioId: string) {
  const resumo = await resumirEtiquetasDoCardapio(tenantId, cardapioId)
  if (!resumo.prontas.length) {
    throw new ErroDeNegocio(422, "ETIQUETA_NAO_PRONTA", "Nenhum item deste cardápio está pronto para etiqueta.", { details: resumo.puladas })
  }
  const amostra = await carregarDados(tenantId, resumo.prontas[0]!.produtoId)
  const fabricacao = hojeNoFuso(amostra.produto.tenant.timezone)
  const formato = formatoPadraoDaEtiqueta(
    negocioTemLogo(amostra.produto.tenant.logoChave, amostra.produto.tenant.logoUrl),
  )

  if (resumo.prontas.length === 1) {
    const gerado = await gerarEtiquetaPdf(tenantId, resumo.prontas[0]!.produtoId, formato, 1, undefined, fabricacao)
    return { nomeDoArquivo: "etiquetas-do-cardapio.pdf", pdf: gerado.pdf, puladas: resumo.puladas }
  }

  let doc: jsPDF | null = null
  for (const produto of resumo.prontas) {
    doc = await acrescentarEtiquetaAoPdf(doc, tenantId, produto.produtoId, formato, fabricacao)
  }
  return {
    nomeDoArquivo: "etiquetas-do-cardapio.pdf",
    pdf: new Uint8Array(doc!.output("arraybuffer")),
    puladas: resumo.puladas,
  }
}

export async function gerarFichaDaSemana(tenantId: string, cardapioId?: string) {
  const db = prismaDoTenant(tenantId)
  const negocio = await db.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { nome: true, timezone: true } })
  const semana = intervaloDaSemana(hojeNoFuso(negocio.timezone))
  const menus = cardapioId
    ? [await produtosDoCardapio(tenantId, cardapioId)]
    : await db.cardapio.findMany({
        where: { dataInicio: { lte: paraDataDoBanco(semana.fim) }, dataFim: { gte: paraDataDoBanco(semana.inicio) } },
        select: { titulo: true, itens: { select: { produto: { select: { id: true, nome: true } } } } },
      }).then((lista) => lista.map((menu) => {
        const vistos = new Set<string>()
        const produtos = []
        for (const item of menu.itens) {
          if (vistos.has(item.produto.id)) continue
          vistos.add(item.produto.id)
          produtos.push(item.produto)
        }
        return { titulo: menu.titulo, produtos }
      }))
  const produtos = menus.flatMap((menu) => menu.produtos.map((produto) => ({ ...produto, cardapio: menu.titulo })))
  const unicos = new Map<string, { id: string; nome: string; cardapio: string }>()
  for (const produto of produtos) if (!unicos.has(produto.id)) unicos.set(produto.id, { id: produto.id, nome: produto.nome, cardapio: produto.cardapio })
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  const lista = [...unicos.values()]
  if (!lista.length) {
    doc.text("Nenhum item na semana.", 15, 20)
  }
  for (const [indice, produto] of lista.entries()) {
    if (indice > 0) doc.addPage()
    const ficha = await obterFichaTecnica(tenantId, produto.id)
    doc.setFontSize(16)
    doc.text(negocio.nome, 15, 18)
    doc.setFontSize(12)
    doc.text(`Ficha da semana · ${produto.cardapio}`, 15, 26)
    doc.setFontSize(10)
    doc.text(produto.nome, 15, 34)
    let y = 42
    if (!ficha.prontaParaEtiqueta) {
      doc.text(`Estado: ${ficha.bloqueios.length ? "incompleto" : "prévia"}. Não é rótulo pronto.`, 15, y)
      y += 6
      for (const bloqueio of ficha.bloqueios) {
        doc.text(doc.splitTextToSize(`• ${bloqueio.mensagem}`, 180), 17, y)
        y += 5
      }
    }
    autoTable(doc, {
      startY: y + 2,
      head: [["Nutriente", "Por 100 g/ml", "Por porção", "%VD"]],
      body: linhasNutricao(ficha.calculo) as CellDef[][],
      theme: "grid",
      styles: { fontSize: 9, textColor: 0, lineColor: 0, lineWidth: 0.1 },
      headStyles: { fillColor: 235, textColor: 0, fontStyle: "bold" },
    })
  }
  return { nomeDoArquivo: "ficha-da-semana.pdf", pdf: new Uint8Array(doc.output("arraybuffer")) }
}
