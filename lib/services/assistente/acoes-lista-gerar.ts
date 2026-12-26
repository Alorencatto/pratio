import type { ContextoAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, paraDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"
import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { gerarOuAbrirLista } from "@/lib/services/listas-compras"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

import { type AtorAcao, type EntradaAcao, gravarAcao, marcaViaCanal } from "./acoes-nucleo"

export type PreviaDeGerarLista = {
  de: ISODateString
  ate: ISODateString
  incluirPendentes: boolean
  novaVersao: boolean
  acaoPrevista: "abrir" | "criar"
  versao: number
  listaId?: string
  texto: string
}

export type ResultadoGerarLista = {
  status: "EXECUTADA"
  listaId: string
  versao: number
  criada: boolean
  periodo: { de: ISODateString; ate: ISODateString }
  texto: string
  marca?: string
}

function resolverPeriodo(
  parametros: Extract<EntradaAcao, { tipo: "LISTA_GERAR" }>["parametros"],
  timezone: string,
  agora: Date,
): { de: ISODateString; ate: ISODateString } {
  const de = parametros.de ?? hojeNoFuso(timezone, agora)
  const ate = parametros.ate ?? somarDias(de, (parametros.dias ?? 7) - 1)
  if (ate < de || ate > somarDias(de, 30)) {
    throw new ErroDeNegocio(422, "PERIODO_INVALIDO", "Informe um período de 1 a 31 dias.")
  }
  return { de, ate }
}

export async function prepararListaGerar(
  tx: TransacaoDoTenant,
  ctx: ContextoAssistente,
  entrada: Extract<EntradaAcao, { tipo: "LISTA_GERAR" }>,
  chavePreparo: string,
  agora: Date,
) {
  const { de, ate } = resolverPeriodo(entrada.parametros, ctx.timezone, agora)
  const incluirPendentes = entrada.parametros.incluirPendentes ?? false
  const novaVersao = entrada.parametros.novaVersao ?? false

  const existente = await tx.listaCompras.findFirst({
    where: {
      periodoDe: paraDataDoBanco(de),
      periodoAte: paraDataDoBanco(ate),
      incluirPendentes,
    },
    orderBy: { versao: "desc" },
    select: { id: true, versao: true },
  })

  const vaiAbrir = Boolean(existente && !novaVersao)
  const versao = vaiAbrir ? existente!.versao : (existente?.versao ?? 0) + 1
  const periodoTxt = `${dataBrasileira(de)} a ${dataBrasileira(ate)}`
  const pendentesTxt = incluirPendentes ? " (incluindo pedidos pendentes)" : ""

  const previa: PreviaDeGerarLista = {
    de,
    ate,
    incluirPendentes,
    novaVersao,
    acaoPrevista: vaiAbrir ? "abrir" : "criar",
    versao,
    ...(vaiAbrir ? { listaId: existente!.id } : {}),
    texto: vaiAbrir
      ? `Abrir a lista de compras já existente (versão ${versao}) para o período de ${periodoTxt}${pendentesTxt}.\nConfirma?`
      : `Criar nova versão (v${versao}) da lista de compras para o período de ${periodoTxt}${pendentesTxt}.\nConfirma?`,
  }

  return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
}

export async function concluirListaGerarStandalone(
  ctx: ContextoAssistente,
  ator: AtorAcao,
  acao: { id: string; previa: unknown },
  agora: Date,
): Promise<ResultadoGerarLista> {
  const db = prismaDoTenant(ctx.tenantId)
  const atual = await db.acaoAssistente.findFirst({
    where: { id: acao.id },
    select: { id: true, status: true, resultado: true, previa: true },
  })
  if (!atual) throw naoEncontrado("Ação")
  if (atual.status === "EXECUTADA" && atual.resultado && typeof atual.resultado === "object") {
    return atual.resultado as ResultadoGerarLista
  }
  if (atual.status !== "PENDENTE") {
    throw conflito("ACAO_ENCERRADA", "A ação já foi encerrada.")
  }

  const previa = (atual.previa ?? acao.previa) as PreviaDeGerarLista
  const { criada, lista } = await gerarOuAbrirLista(
    ctx.tenantId,
    { userId: ator.userId, papel: ator.papel },
    {
      de: previa.de,
      ate: previa.ate,
      incluirPendentes: previa.incluirPendentes,
      novaVersao: previa.novaVersao,
    },
    { canal: "ASSISTENTE" },
  )

  const marca = marcaViaCanal(ctx.canal, ctx.nomeUsuario)
  const periodoTxt = `${dataBrasileira(lista.periodo.de)} a ${dataBrasileira(lista.periodo.ate)}`
  const resultado: ResultadoGerarLista = {
    status: "EXECUTADA",
    listaId: lista.id,
    versao: lista.versao,
    criada,
    periodo: lista.periodo,
    texto: criada
      ? `Lista de compras v${lista.versao} criada para ${periodoTxt}${marca ? ` (${marca})` : ""}.`
      : `Lista de compras v${lista.versao} aberta para ${periodoTxt}${marca ? ` (${marca})` : ""}.`,
    ...(marca ? { marca } : {}),
  }

  const marcado = await db.acaoAssistente.updateMany({
    where: { id: acao.id, status: "PENDENTE" },
    data: { status: "EXECUTADA", resultado, executadaEm: agora },
  })
  if (marcado.count === 0) {
    const final = await db.acaoAssistente.findFirst({
      where: { id: acao.id },
      select: { status: true, resultado: true },
    })
    if (final?.status === "EXECUTADA" && final.resultado && typeof final.resultado === "object") {
      return final.resultado as ResultadoGerarLista
    }
  }
  return resultado
}

export function rejeitarDesfazerListaGerar(): never {
  throw conflito("ACAO_SEM_DESFAZER", "Geração de lista de compras não pode ser desfeita pelo assistente.")
}
