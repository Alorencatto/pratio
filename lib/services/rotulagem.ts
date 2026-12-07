import { obterLoteParaEtiqueta } from "./consulta-de-lotes"
import { jsPDF } from "jspdf"
import autoTable, { type CellDef } from "jspdf-autotable"

import { validarProntidaParaEtiqueta, type EntradaRotulagem } from "@/lib/domain/rotulagem"
import { naoEncontrado, ErroDeNegocio } from "@/lib/http/erros"
import { ehDataValida, hojeNoFuso, somarDias, type ISODateString } from "@/lib/domain/datas"
import { normalizarHex } from "@/lib/domain/cor"
import { criarPdfDeEtiquetas, type ConteudoEtiqueta } from "@/lib/services/etiqueta-colorida"
import { garantirCalculoNutricionalDoProduto } from "@/lib/services/garantir-calculo-nutricional"
import { lerLogoParaPdf } from "@/lib/storage/logos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const VERSAO_CHECKLIST = "RDC-429-2020_IN-75-2020_RDC-727-2022_MVP-1"
const ROTULOS_NUTRIENTES: Record<string, string> = {
  calorias: "Valor energético",
  carboidratos: "Carboidratos",
  proteinas: "Proteínas",
  gorduras: "Gorduras totais",
  gorduras_saturadas: "Gorduras saturadas",
  gorduras_trans: "Gorduras trans",
  fibras: "Fibra alimentar",
  sodio: "Sódio",
  acucares_totais: "Açúcares totais",
  acucares_adicionados: "Açúcares adicionados",
}

const VALORES_DIARIOS: Record<string, number | null> = {
  calorias: 2000,
  carboidratos: 300,
  acucares_totais: null,
  acucares_adicionados: 50,
  proteinas: 75,
  gorduras: 55,
  gorduras_saturadas: 20,
  gorduras_trans: null,
  fibras: 25,
  sodio: 2000,
}

type CalculoRotulagem = NonNullable<EntradaRotulagem["calculo"]>

const decimalParaNumero = (valor: { toString(): string } | null) => valor === null ? null : Number(valor.toString())
const unidadeRotulagem = (unidade: string | null): "G" | "ML" | "UN" | null => unidade === "G" || unidade === "ML" || unidade === "UN" ? unidade : null
const ingredientesDoTexto = (texto: string | null) => texto?.split(",").map((item) => item.trim()).filter(Boolean) ?? []

export async function carregarDados(tenantId: string, produtoId: string) {
  await garantirCalculoNutricionalDoProduto(tenantId, produtoId)
  const produto = await prismaDoTenant(tenantId).produto.findFirst({
    where: { id: produtoId },
    select: {
      id: true,
      nome: true,
      tipo: true,
      validadeDias: true,
      pesoLiquidoG: true,
      porcaoQuantidade: true,
      porcaoUnidade: true,
      porcoesPorEmbalagem: true,
      medidaCaseira: true,
      ingredientesTexto: true,
      estadoAlergenico: true,
      alergenicosDetalhados: { orderBy: { chave: "asc" }, select: { chave: true, estado: true } },
      calculoNutricional: {
        select: {
          estado: true,
          quantidadeFinal: true,
          unidadeFinal: true,
          nutrientes: {
            orderBy: { nutriente: { ordem: "asc" } },
            select: { valorPor100: true, valorPorPorcao: true, estado: true, unidade: true, nutriente: { select: { chave: true, nome: true } } },
          },
        },
      },
      tenant: { select: { nome: true, documento: true, corPrimaria: true, logoChave: true, timezone: true } },
    },
  })
  if (!produto) throw naoEncontrado("Produto")

  const calculo: CalculoRotulagem | null = produto.calculoNutricional
    ? {
        estado: produto.calculoNutricional.estado,
        quantidadeFinal: decimalParaNumero(produto.calculoNutricional.quantidadeFinal),
        unidadeFinal: produto.calculoNutricional.unidadeFinal === "G" || produto.calculoNutricional.unidadeFinal === "ML" ? produto.calculoNutricional.unidadeFinal : null,
        nutrientes: produto.calculoNutricional.nutrientes.map((item) => ({
          chave: item.nutriente.chave,
          valorPor100: decimalParaNumero(item.valorPor100),
          valorPorPorcao: decimalParaNumero(item.valorPorPorcao),
          unidade: item.unidade,
          estado: item.estado,
        })),
      }
    : null

  const entrada: EntradaRotulagem = {
    produto: {
      tipo: produto.tipo,
      validadeDias: produto.validadeDias,
      pesoLiquidoG: decimalParaNumero(produto.pesoLiquidoG),
      porcaoQuantidade: decimalParaNumero(produto.porcaoQuantidade),
      porcaoUnidade: unidadeRotulagem(produto.porcaoUnidade),
      porcoesPorEmbalagem: decimalParaNumero(produto.porcoesPorEmbalagem),
      medidaCaseira: produto.medidaCaseira,
      ingredientes: ingredientesDoTexto(produto.ingredientesTexto),
      estadoAlergenico: produto.estadoAlergenico,
    },
    negocio: { nome: produto.tenant.nome, documento: produto.tenant.documento },
    calculo,
  }

  return {
    produto,
    entrada,
    prontidao: validarProntidaParaEtiqueta(entrada),
    ingredientes: entrada.produto.ingredientes,
    alergenicos: produto.alergenicosDetalhados,
    calculo,
  }
}

export async function obterProntidaoRotulo(tenantId: string, produtoId: string) {
  const { produto, prontidao } = await carregarDados(tenantId, produtoId)
  return {
    ...prontidao,
    temLogo: Boolean(produto.tenant.logoChave),
    hoje: hojeNoFuso(produto.tenant.timezone),
  }
}

export async function obterFichaTecnica(tenantId: string, produtoId: string) {
  const dados = await carregarDados(tenantId, produtoId)
  return {
    versaoChecklist: VERSAO_CHECKLIST,
    prontaParaEtiqueta: dados.prontidao.pronta,
    bloqueios: dados.prontidao.bloqueios,
    produto: {
      id: dados.produto.id,
      nome: dados.produto.nome,
      tipo: dados.produto.tipo,
      pesoLiquidoG: dados.entrada.produto.pesoLiquidoG,
      porcaoQuantidade: dados.entrada.produto.porcaoQuantidade,
      porcaoUnidade: dados.entrada.produto.porcaoUnidade,
      porcoesPorEmbalagem: dados.entrada.produto.porcoesPorEmbalagem,
      medidaCaseira: dados.produto.medidaCaseira,
      validadeDias: dados.entrada.produto.validadeDias,
    },
    negocio: dados.entrada.negocio,
    ingredientes: dados.ingredientes,
    alergenicos: dados.alergenicos,
    estadoAlergenico: dados.entrada.produto.estadoAlergenico,
    calculo: dados.calculo,
  }
}

function textoUnidade(unidade: "KCAL" | "G" | "MG" | "UG") {
  return { KCAL: "kcal", G: "g", MG: "mg", UG: "µg" }[unidade]
}

function textoValor(valor: number | null, estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO", unidade: "KCAL" | "G" | "MG" | "UG") {
  if (estado === "DESCONHECIDO" || valor === null) return "desconhecido"
  if (estado === "TRACO") return "traço"
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} ${textoUnidade(unidade)}`
}

export function linhasNutricao(calculo: CalculoRotulagem | null) {
  const porChave = new Map(calculo?.nutrientes.map((item) => [item.chave, item]) ?? [])
  return Object.entries(ROTULOS_NUTRIENTES).map(([chave, nome]) => {
    const item = porChave.get(chave)
    const vd = VALORES_DIARIOS[chave]
    const percentual = item?.estado === "CONHECIDO" && item.valorPorPorcao !== null && vd ? `${Math.round((item.valorPorPorcao / vd) * 100)}%` : "—"
    return [nome, item ? textoValor(item.valorPor100, item.estado, item.unidade) : "desconhecido", item ? textoValor(item.valorPorPorcao, item.estado, item.unidade) : "desconhecido", percentual] as [string, string, string, string]
  })
}

function alertasFrontais(calculo: CalculoRotulagem | null, unidade: "G" | "ML" | null) {
  const porChave = new Map(calculo?.nutrientes.map((item) => [item.chave, item]) ?? [])
  const limiar = unidade === "ML" ? { acucares_adicionados: 7.5, gorduras_saturadas: 3, sodio: 300 } : { acucares_adicionados: 15, gorduras_saturadas: 6, sodio: 600 }
  return Object.entries(limiar).filter(([chave, limite]) => {
    const item = porChave.get(chave)
    return item?.estado === "CONHECIDO" && item.valorPor100 !== null && item.valorPor100 >= limite
  }).map(([chave]) => ROTULOS_NUTRIENTES[chave])
}

function textoAlergenicos(alergenicos: Array<{ chave: string; estado: string }>) {
  const ativos = alergenicos.filter((item) => item.estado === "CONTEM" || item.estado === "PODE_CONTER")
  if (!ativos.length) return "Nenhum alergênico declarado no cadastro."
  return ativos.map((item) => `${item.chave}: ${item.estado === "PODE_CONTER" ? "pode conter" : "contém"}`).join("; ")
}

function criarCabecalho(nome: string, titulo: string, negocio: { nome: string; documento: string | null }) {
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  doc.setTextColor(0)
  doc.setFontSize(16)
  doc.text(negocio.nome, 15, 18)
  doc.setFontSize(12)
  doc.text(titulo, 15, 26)
  doc.setFontSize(10)
  doc.text(`Produto: ${nome}`, 15, 34)
  doc.text(`Produtor: ${negocio.nome}${negocio.documento ? ` · ${negocio.documento}` : ""}`, 15, 40)
  return doc
}

export async function gerarFichaTecnicaPdf(tenantId: string, produtoId: string) {
  const ficha = await obterFichaTecnica(tenantId, produtoId)
  const doc = criarCabecalho(ficha.produto.nome, "Ficha técnica nutricional", ficha.negocio)
  let y = 48
  if (!ficha.prontaParaEtiqueta) {
    doc.setFontSize(11)
    doc.text("PRÉVIA — NÃO PRONTA PARA ETIQUETA", 15, y)
    y += 7
    doc.setFontSize(9)
    for (const bloqueio of ficha.bloqueios) {
      doc.text(doc.splitTextToSize(`• ${bloqueio.mensagem}`, 180), 17, y)
      y += 5
    }
    y += 3
  }

  doc.setFontSize(10)
  doc.text(`Porção: ${ficha.produto.porcaoQuantidade ?? "desconhecida"} ${ficha.produto.porcaoUnidade ?? ""} · ${ficha.produto.medidaCaseira ?? "medida caseira desconhecida"}`.trim(), 15, y)
  doc.text(`Porções/embalagem: ${ficha.produto.porcoesPorEmbalagem ?? "desconhecidas"}`, 110, y)
  y += 7
  doc.text(`Ingredientes: ${ficha.ingredientes.length ? ficha.ingredientes.join(", ") : "desconhecidos"}`, 15, y, { maxWidth: 180 })
  y += 7
  doc.text(`Alergênicos (${ficha.estadoAlergenico.toLowerCase()}): ${textoAlergenicos(ficha.alergenicos)}`, 15, y, { maxWidth: 180 })
  y += 8
  doc.setFontSize(8)
  doc.text("Valores estimados a partir dos dados cadastrados. O produtor é responsável pela revisão do rótulo.", 15, y, { maxWidth: 180 })
  y += 6
  autoTable(doc, {
    startY: y,
    head: [["Nutriente", "Por 100 g/ml", "Por porção", "%VD"]],
    body: linhasNutricao(ficha.calculo) as CellDef[][],
    theme: "grid",
    styles: { fontSize: 9, textColor: 0, lineColor: 0, lineWidth: 0.1 },
    headStyles: { fillColor: 235, textColor: 0, fontStyle: "bold" },
  })
  return { nomeDoArquivo: `ficha-tecnica-${ficha.produto.id}.pdf`, pdf: new Uint8Array(doc.output("arraybuffer")) }
}

type DadosEtiqueta = Awaited<ReturnType<typeof carregarDados>>

export function conteudoDaEtiqueta(dados: DadosEtiqueta, datas?: string): ConteudoEtiqueta {
  const produto = dados.entrada.produto
  const alertas = alertasFrontais(dados.calculo, produto.porcaoUnidade === "ML" ? "ML" : "G")
  return {
    negocio: dados.produto.tenant.nome,
    produto: dados.produto.nome,
    peso: produto.pesoLiquidoG,
    blocos: [
      { texto: datas ?? `Validade: ${produto.validadeDias} dias`, tamanho: 10, negrito: true },
      { texto: `Produtor: ${dados.produto.tenant.documento ?? dados.produto.tenant.nome}`, tamanho: 8 },
      { texto: `Porção: ${produto.porcaoQuantidade} ${produto.porcaoUnidade?.toLowerCase()} (${produto.medidaCaseira}) · Porções por embalagem: ${produto.porcoesPorEmbalagem}`, tamanho: 8 },
      { texto: `Ingredientes: ${dados.ingredientes.join(", ")}`, tamanho: 8 },
      { texto: `ALÉRGICOS: ${textoAlergenicos(dados.alergenicos)}`, tamanho: 8, negrito: true },
      ...alertas.map((texto) => ({ texto: `ALTO EM: ${texto}`, tamanho: 9, negrito: true })),
    ],
    desenharTabela(doc, y) {
      doc.setFontSize(9)
      doc.text("INFORMAÇÃO NUTRICIONAL", 40, y, { align: "center" })
      autoTable(doc, {
        startY: y + 3,
        head: [["Nutriente", "100 g/ml", "Porção", "%VD"]],
        body: linhasNutricao(dados.calculo) as CellDef[][],
        theme: "grid",
        margin: { left: 5, right: 5 },
        tableWidth: 70,
        columnStyles: { 0: { cellWidth: 28 }, 1: { cellWidth: 16 }, 2: { cellWidth: 16 }, 3: { cellWidth: 10 } },
        styles: { fontSize: 8, cellPadding: 0.8, textColor: 0, lineColor: 0, lineWidth: 0.1 },
        headStyles: { fillColor: 255, textColor: 0, fontStyle: "bold" },
      })
      return (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY
    },
    rodape: `Valores estimados. O produtor é responsável pela revisão do rótulo. * Percentual de valores diários fornecidos pela porção. Checklist ${VERSAO_CHECKLIST}`,
  }
}

export async function carregarMarcaDaEtiqueta(tenantId: string, negocio: Pick<DadosEtiqueta["produto"]["tenant"], "corPrimaria" | "logoChave">, formato?: "colorida" | "termica") {
  const usarCor = formato === "colorida" || (formato === undefined && Boolean(negocio.logoChave))
  const logo = usarCor ? await lerLogoParaPdf(tenantId, negocio.logoChave) : null
  return {
    cor: usarCor ? normalizarHex(negocio.corPrimaria ?? "") ?? "#16A34A" : "#000000",
    logo,
    avisoLogo: usarCor && Boolean(negocio.logoChave) && !logo,
  }
}

const dataImpressa = (data: ISODateString) => data.split("-").reverse().join("/")

export async function gerarEtiquetaPdf(tenantId: string, produtoId: string, formato?: "termica" | "colorida", quantidade = 1, loteId?: string, fabricacao?: string) {
  const lote = loteId === undefined ? undefined : await obterLoteParaEtiqueta(tenantId, produtoId, loteId)
  const dados = await carregarDados(tenantId, produtoId)
  const bloqueios = dados.prontidao.bloqueios.filter((bloqueio) => !lote || bloqueio.codigo !== "VALIDADE_AUSENTE")
  if (bloqueios.length) {
    throw new ErroDeNegocio(422, "ETIQUETA_NAO_PRONTA", "A etiqueta não pode ser gerada enquanto houver requisitos pendentes.", { details: bloqueios })
  }
  const negocio = dados.produto.tenant
  const data = fabricacao ?? hojeNoFuso(negocio.timezone)
  if (!lote && !ehDataValida(data)) {
    throw new ErroDeNegocio(422, "FABRICACAO_INVALIDA", "Informe uma data de fabricação válida.")
  }
  const datas = lote
    ? `Val: ${dataImpressa(lote.validade)} · Lote: ${lote.codigo}`
    : `Fab: ${dataImpressa(data as ISODateString)} · Val: ${dataImpressa(somarDias(data as ISODateString, dados.entrada.produto.validadeDias!))}`
  const marca = await carregarMarcaDaEtiqueta(tenantId, negocio, formato)
  const conteudo = conteudoDaEtiqueta(dados, datas)
  const doc = criarPdfDeEtiquetas(Array.from({ length: quantidade }, () => conteudo), marca)
  return { nomeDoArquivo: `etiqueta-${produtoId}.pdf`, pdf: new Uint8Array(doc.output("arraybuffer")), avisoLogo: marca.avisoLogo }
}
