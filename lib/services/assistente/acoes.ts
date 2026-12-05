import type { z } from "zod"

import type { ContextoAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, paraDataDoBanco } from "@/lib/domain/datas"
import { podeAcessarProducao } from "@/lib/domain/permissoes"
import { conflito, ErroDeNegocio, naoEncontrado, semPermissao } from "@/lib/http/erros"
import type { esquemaPrepararAcao } from "@/lib/schemas/assistente"
import { marcarCompradosNaTransacao } from "@/lib/services/listas-compras"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

type Entrada = z.output<typeof esquemaPrepararAcao>
const CINCO_MINUTOS = 300_000

const normalizar = (valor: string) => valor.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR")

function identidade(ctx: ContextoAssistente) {
  return { tenantId: ctx.tenantId, vinculoId: ctx.vinculoId, userId: ctx.userId, chatId: ctx.chatId }
}

async function validarAcesso(tx: TransacaoDoTenant, ctx: ContextoAssistente) {
  if (ctx.canal !== "TELEGRAM" || !/^\d+$/.test(ctx.usuarioCanal) || ctx.usuarioCanal !== ctx.chatId) {
    throw semPermissao()
  }
  const [vinculo, membro] = await Promise.all([
    tx.vinculoCanal.findFirst({
      where: { id: ctx.vinculoId, userId: ctx.userId, canal: ctx.canal, usuarioCanal: ctx.usuarioCanal, revogadoEm: null },
      select: { id: true },
    }),
    tx.membership.findFirst({
      where: { userId: ctx.userId, ativo: true, user: { ativo: true } },
      select: { papel: true },
    }),
  ])
  if (!vinculo || !membro || !podeAcessarProducao(membro.papel)) throw semPermissao()
  return { userId: ctx.userId, papel: membro.papel }
}

async function transacaoDaAcao<T>(ctx: ContextoAssistente, executar: (tx: TransacaoDoTenant) => Promise<T>): Promise<T> {
  const db = prismaDoTenant(ctx.tenantId)
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      return await db.$transaction(executar, { isolationLevel: "Serializable" })
    } catch (erro) {
      if (!erro || typeof erro !== "object" || !("code" in erro) || !["P2002", "P2034"].includes(String(erro.code))) throw erro
    }
  }
  throw conflito("ACAO_CONCORRENTE", "A ação mudou. Tente novamente.")
}

export async function prepararAcao(ctx: ContextoAssistente, entrada: Entrada, chavePreparo: string) {
  return transacaoDaAcao(ctx, async (tx) => {
    await validarAcesso(tx, ctx)
    const anterior = await tx.acaoAssistente.findFirst({ where: { ...identidade(ctx), chavePreparo } })
    if (anterior) {
      const parametros = anterior.parametros as Entrada["parametros"]
      if (anterior.tipo !== entrada.tipo || parametros.listaId !== entrada.parametros.listaId
        || JSON.stringify(parametros.itens.map((item) => [item.insumo, item.comprado]))
        !== JSON.stringify(entrada.parametros.itens.map((item) => [item.insumo, item.comprado]))) {
        throw conflito("CHAVE_REUTILIZADA", "Esta chave já foi usada para outra ação.")
      }
      return { acaoId: anterior.id, previa: anterior.previa, expiraEm: anterior.expiraEm, status: anterior.status }
    }
    const agora = new Date()
    const recentes = await tx.acaoAssistente.count({
      where: { vinculoId: ctx.vinculoId, createdAt: { gte: new Date(agora.getTime() - 60_000) } },
    })
    if (recentes >= 20) throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Aguarde um minuto e tente novamente.")
    const hoje = paraDataDoBanco(hojeNoFuso(ctx.timezone, agora))
    const lista = await tx.listaCompras.findFirst({
      where: entrada.parametros.listaId
        ? { id: entrada.parametros.listaId }
        : { periodoDe: { lte: hoje }, periodoAte: { gte: hoje } },
      orderBy: [{ createdAt: "desc" }, { versao: "desc" }, { id: "desc" }],
      select: { id: true, titulo: true, itens: { where: { embalagensComprar: { gt: 0 } }, select: { id: true, nomeSnapshot: true, comprado: true } } },
    })
    if (!lista) throw naoEncontrado("Lista de compras")
    const alteracoes = new Map<string, { id: string; nome: string; antes: boolean; depois: boolean }>()
    for (const pedido of entrada.parametros.itens) {
      const termo = normalizar(pedido.insumo)
      const exatos = lista.itens.filter((item) => normalizar(item.nomeSnapshot) === termo)
      const opcoes = exatos.length ? exatos : lista.itens.filter((item) => normalizar(item.nomeSnapshot).includes(termo))
      if (opcoes.length === 0) throw naoEncontrado("Item da lista")
      if (opcoes.length > 1) return { opcoes: opcoes.map((item) => ({ insumo: item.nomeSnapshot })) }
      const [item] = opcoes
      alteracoes.set(item.id, { id: item.id, nome: item.nomeSnapshot, antes: item.comprado, depois: pedido.comprado })
    }
    const itens = [...alteracoes.values()].filter((item) => item.antes !== item.depois)
    if (!itens.length) throw conflito("LISTA_INALTERADA", "Os itens já estão com a marcação solicitada.")
    const previa = {
      listaId: lista.id,
      texto: [lista.titulo, ...itens.map((item) => `${item.nome}: ${item.depois ? "marcar como comprado" : "desmarcar compra"}`), "Confirma?"].join("\n"),
      antes: itens.map((item) => ({ id: item.id, comprado: item.antes })),
      depois: itens.map((item) => ({ id: item.id, comprado: item.depois })),
    }
    const acao = await tx.acaoAssistente.create({ data: {
      ...identidade(ctx), chavePreparo, tipo: entrada.tipo, parametros: entrada.parametros, previa,
      expiraEm: new Date(agora.getTime() + CINCO_MINUTOS),
    } })
    return { acaoId: acao.id, previa, expiraEm: acao.expiraEm, status: acao.status }
  })
}

export async function resolverAcao(ctx: ContextoAssistente, acaoId: string, operacao: "confirmar" | "cancelar" | "desfazer") {
  const resultado = await transacaoDaAcao(ctx, async (tx) => {
    const acao = await tx.acaoAssistente.findFirst({ where: { ...identidade(ctx), id: acaoId } })
    if (!acao) throw naoEncontrado("Ação")
    const ator = await validarAcesso(tx, ctx)
    const agora = new Date()
    if (operacao === "cancelar") {
      if (acao.status === "CANCELADA") return { status: acao.status }
      if (acao.status !== "PENDENTE") throw conflito("ACAO_ENCERRADA", "A ação já foi encerrada.")
      await tx.acaoAssistente.update({ where: { id: acao.id }, data: { status: "CANCELADA" } })
      return { status: "CANCELADA" }
    }
    const desfazer = operacao === "desfazer"
    if (desfazer && acao.status === "DESFEITA") return { status: "DESFEITA" }
    if (!desfazer && acao.status === "EXECUTADA") return acao.resultado
    if (desfazer
      ? acao.status !== "EXECUTADA" || !acao.executadaEm || agora.getTime() - acao.executadaEm.getTime() >= CINCO_MINUTOS
      : acao.status !== "PENDENTE" || acao.expiraEm <= agora) {
      throw conflito("ACAO_INDISPONIVEL", "Esta ação expirou ou já foi encerrada.")
    }
    const previa = acao.previa as { listaId: string; antes: { id: string; comprado: boolean }[]; depois: { id: string; comprado: boolean }[] }
    const antes = desfazer ? previa.depois : previa.antes
    const depois = desfazer ? previa.antes : previa.depois
    const atuais = await tx.listaComprasItem.findMany({
      where: { listaId: previa.listaId, id: { in: antes.map((item) => item.id) } },
      select: { id: true, comprado: true },
    })
    const estado = new Map(atuais.map((item) => [item.id, item.comprado]))
    if (antes.some((item) => estado.get(item.id) !== item.comprado)) {
      if (!desfazer) await tx.acaoAssistente.update({ where: { id: acao.id }, data: { status: "FALHOU" } })
      return "PREVIA_DESATUALIZADA" as const
    }
    await marcarCompradosNaTransacao(tx, ator, previa.listaId, { itens: depois })
    const status = desfazer ? "DESFEITA" : "EXECUTADA"
    const resultado = { status, listaId: previa.listaId, texto: desfazer ? "Marcação desfeita." : "Lista de compras atualizada." }
    await tx.auditLog.create({ data: {
      tenantId: ctx.tenantId, userId: ctx.userId, entidade: "ListaCompras", entidadeId: previa.listaId,
      acao: desfazer ? "DESFAZER_MARCACAO" : "MARCAR_COMPRADOS",
      antes: { itens: antes }, depois: { itens: depois, origem: "ASSISTENTE", canal: ctx.canal, vinculoId: ctx.vinculoId, acaoId },
    } })
    await tx.acaoAssistente.update({
      where: { id: acao.id }, data: desfazer ? { status } : { status, resultado, executadaEm: agora },
    })
    return resultado
  })
  if (resultado === "PREVIA_DESATUALIZADA") {
    throw conflito("PREVIA_DESATUALIZADA", "A lista mudou. Solicite uma nova prévia.")
  }
  return resultado
}
