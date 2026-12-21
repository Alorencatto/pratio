import { decidirAcaoDaColeta } from "@/lib/domain/coleta-mercado"
import { ADAPTADORES_MERCADO } from "@/lib/integrations/mercados/adaptadores"
import { ehUrlInexistente, esperar, fetchPadrao } from "@/lib/integrations/mercados/http-mercado"
import {
  ORCAMENTO_EXECUCAO_MS,
  PAUSA_ENTRE_REQUISICOES_MS,
  type AdaptadorMercado,
  type FetchMercado,
} from "@/lib/integrations/mercados/tipos"
import { prisma } from "@/lib/prisma"

import { garantirFontesDeSalto } from "./fontes-mercado"
import { gravarOfertaDeMercado } from "./gravar-oferta-mercado"

export type ResultadoColetaMercado = {
  codigo: string
  acao: "continuar" | "iniciar" | "pular" | "falhou"
  produtosLidos: number
  concluida: boolean
  erro?: string
}

function filaDe(valor: unknown): string[] {
  return Array.isArray(valor) ? valor.filter((item): item is string => typeof item === "string") : []
}

async function coletaEmAndamento(fonteId: string) {
  return prisma.coletaMercado.findFirst({
    where: { fonteId, status: "EM_ANDAMENTO" },
    orderBy: { iniciadaEm: "desc" },
  })
}

async function iniciarColeta(fonteId: string, adaptador: AdaptadorMercado, fetchFn: FetchMercado) {
  const urls = await adaptador.listarUrls(fetchFn)
  return prisma.coletaMercado.create({
    data: { fonteId, filaUrls: urls, cursorIndice: 0, produtosLidos: 0, status: "EM_ANDAMENTO" },
  })
}

async function avancarColeta(
  coletaId: string,
  fonteId: string,
  adaptador: AdaptadorMercado,
  fetchFn: FetchMercado,
  pausaMs: number,
  orcamentoMs: number,
) {
  const inicio = Date.now()
  let coleta = await prisma.coletaMercado.findFirstOrThrow({ where: { id: coletaId } })
  const fila = filaDe(coleta.filaUrls)
  let cursor = coleta.cursorIndice
  let lidos = coleta.produtosLidos

  while (cursor < fila.length && Date.now() - inicio < orcamentoMs) {
    const url = fila[cursor]!
    if (cursor > coleta.cursorIndice || lidos > 0) await esperar(pausaMs)
    let ofertas: Awaited<ReturnType<AdaptadorMercado["lerOfertas"]>> = []
    try {
      ofertas = await adaptador.lerOfertas(fetchFn, url)
    } catch (erro) {
      if (!ehUrlInexistente(erro)) throw erro
    }
    for (const oferta of ofertas) {
      await gravarOfertaDeMercado(fonteId, coleta.id, oferta)
      lidos += 1
    }
    cursor += 1
    coleta = await prisma.coletaMercado.update({
      where: { id: coleta.id },
      data: { cursorIndice: cursor, produtosLidos: lidos },
    })
  }

  if (cursor >= fila.length) {
    await prisma.coletaMercado.update({
      where: { id: coleta.id },
      data: { status: "CONCLUIDA", concluidaEm: new Date(), erro: null },
    })
    await prisma.mercadoFonte.update({
      where: { id: fonteId },
      data: { ultimaColetaOkEm: new Date(), ultimoErro: null },
    })
    return { produtosLidos: lidos, concluida: true }
  }

  return { produtosLidos: lidos, concluida: false }
}

async function marcarFalha(fonteId: string, coletaId: string | null, erro: unknown) {
  const mensagem = erro instanceof Error ? erro.message : "Falha na coleta do mercado."
  if (coletaId) {
    await prisma.coletaMercado.update({
      where: { id: coletaId },
      data: { status: "FALHOU", erro: mensagem, concluidaEm: new Date() },
    })
  }
  await prisma.mercadoFonte.update({
    where: { id: fonteId },
    data: { ultimaFalhaEm: new Date(), ultimoErro: mensagem },
  })
  return mensagem
}

/** Coleta compartilhada de Salto. Um mercado falha e os outros seguem. Não grava Insumo. */
export async function executarColetaDeMercados(opcoes: {
  origem: "cron" | "manual"
  fetchFn?: FetchMercado
  pausaMs?: number
  orcamentoMs?: number
} = { origem: "cron" }) {
  const fetchFn = opcoes.fetchFn ?? fetchPadrao
  const pausaMs = opcoes.pausaMs ?? PAUSA_ENTRE_REQUISICOES_MS
  const orcamentoMs = opcoes.orcamentoMs ?? ORCAMENTO_EXECUCAO_MS
  const fontes = await garantirFontesDeSalto()
  const resultados: ResultadoColetaMercado[] = []

  for (const fonte of fontes) {
    const adaptador = ADAPTADORES_MERCADO.find((item) => item.codigo === fonte.codigo)
    if (!adaptador) continue
    const emAndamento = await coletaEmAndamento(fonte.id)
    const acao = opcoes.origem === "manual" && !emAndamento
      ? "iniciar"
      : decidirAcaoDaColeta({
          temColetaEmAndamento: Boolean(emAndamento),
          ultimaColetaOkEm: fonte.ultimaColetaOkEm,
        })
    if (acao === "pular") {
      resultados.push({ codigo: fonte.codigo, acao, produtosLidos: 0, concluida: true })
      continue
    }

    let coletaId = emAndamento?.id ?? null
    try {
      const coleta = emAndamento ?? await iniciarColeta(fonte.id, adaptador, fetchFn)
      coletaId = coleta.id
      const avanco = await avancarColeta(coleta.id, fonte.id, adaptador, fetchFn, pausaMs, orcamentoMs)
      resultados.push({ codigo: fonte.codigo, acao, ...avanco })
    } catch (erro) {
      const mensagem = await marcarFalha(fonte.id, coletaId, erro)
      resultados.push({ codigo: fonte.codigo, acao: "falhou", produtosLidos: 0, concluida: false, erro: mensagem })
    }
  }

  return { resultados, falhas: resultados.filter((item) => item.acao === "falhou").length }
}
