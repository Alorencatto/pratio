import type { ContextoAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, paraDataDoBanco } from "@/lib/domain/datas"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { conflito, ErroDeNegocio, naoEncontrado, semPermissao } from "@/lib/http/erros"
import { marcarCompradosNaTransacao } from "@/lib/services/listas-compras"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

import {
  type AtorAcao,
  CINCO_MINUTOS,
  type EntradaAcao,
  type OrigemResolucao,
  exigirPapelDaAcao,
  exigirPapelParaDesfazer,
  gravarAcao,
  identidadeDaAcao,
  marcaViaCanal,
  mesmaIntencaoDaAcao,
  podeDesfazerAcaoDoAssistente,
  transacaoDaAcao,
  validarAcessoDaAcao,
  veTodasAsAcoesDoAssistente,
} from "./acoes-nucleo"
import { concluirCompraStandalone, prepararCompra } from "./acoes-compra"
import { concluirPagamento, concluirStatus, prepararPagamento, prepararStatus } from "./acoes-pedido"

type SinalCompra = {
  __compra: true
  acao: {
    id: string
    status: string
    previa: unknown
    resultado: unknown
    executadaEm: Date | null
  }
  ator: AtorAcao
  desfazer: boolean
  agora: Date
  efeito: ContextoDeEfeito
}

type ContextoDeEfeito = {
  tenantId: string
  userId: string
  nomeUsuario: string
  canal?: string | null
  vinculoId?: string | null
  origem: OrigemResolucao
}

type AcaoCarregada = {
  id: string
  tipo: string
  status: string
  expiraEm: Date
  executadaEm: Date | null
  previa: unknown
  resultado: unknown
  vinculoId: string
  chatId: string
  userId: string
}

function ehSinalCompra(valor: unknown): valor is SinalCompra {
  return Boolean(valor && typeof valor === "object" && "__compra" in valor && (valor as SinalCompra).__compra)
}

const normalizar = (valor: string) => valor.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR")

function efeitoDoChat(ctx: ContextoAssistente): ContextoDeEfeito {
  return {
    tenantId: ctx.tenantId,
    userId: ctx.userId,
    nomeUsuario: ctx.nomeUsuario,
    canal: ctx.canal,
    vinculoId: ctx.vinculoId,
    origem: "ASSISTENTE",
  }
}

async function executarOperacaoDaAcao(
  tx: TransacaoDoTenant,
  efeito: ContextoDeEfeito,
  ator: AtorAcao,
  acao: AcaoCarregada,
  operacao: "confirmar" | "cancelar" | "desfazer",
) {
  if (operacao === "desfazer") exigirPapelParaDesfazer(acao.tipo, ator.papel)
  else exigirPapelDaAcao(acao.tipo, ator.papel)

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
    ? !podeDesfazerAcaoDoAssistente(acao, ator.papel, agora)
    : acao.status !== "PENDENTE" || acao.expiraEm <= agora) {
    throw conflito("ACAO_INDISPONIVEL", "Esta ação expirou ou já foi encerrada.")
  }
  if (acao.tipo === "PEDIDO_MUDAR_STATUS") return concluirStatus(tx, efeito, ator, acao, desfazer, agora)
  if (acao.tipo === "PEDIDO_REGISTRAR_PAGAMENTO") return concluirPagamento(tx, efeito, ator, acao, desfazer, agora)
  if (acao.tipo === "COMPRA_REGISTRAR") {
    const sinal: SinalCompra = { __compra: true, acao, ator, desfazer, agora, efeito }
    return sinal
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
  const marca = efeito.origem === "ASSISTENTE" ? marcaViaCanal(efeito.canal, efeito.nomeUsuario) : undefined
  const resultadoLista = {
    status,
    listaId: previa.listaId,
    texto: desfazer ? "Marcação desfeita." : "Lista de compras atualizada.",
    ...(desfazer && efeito.origem === "PAINEL" ? { desfeitaVia: "painel" as const } : {}),
    ...(marca ? { marca } : {}),
  }
  await tx.auditLog.create({ data: {
    tenantId: efeito.tenantId, userId: efeito.userId, entidade: "ListaCompras", entidadeId: previa.listaId,
    acao: desfazer ? "DESFAZER_MARCACAO" : "MARCAR_COMPRADOS",
    antes: { itens: antes },
    depois: {
      itens: depois,
      origem: efeito.origem,
      canal: efeito.canal ?? null,
      vinculoId: efeito.vinculoId ?? null,
      acaoId: acao.id,
      ...(marca ? { marca } : {}),
    },
  } })
  await tx.acaoAssistente.update({
    where: { id: acao.id },
    data: desfazer
      ? {
        status,
        resultado: {
          ...(acao.resultado && typeof acao.resultado === "object" ? acao.resultado as object : {}),
          ...resultadoLista,
        },
      }
      : { status, resultado: resultadoLista, executadaEm: agora },
  })
  return resultadoLista
}

async function finalizarResultado(resultado: unknown, efeito?: ContextoDeEfeito) {
  if (ehSinalCompra(resultado)) {
    const ctxCompra = {
      tenantId: resultado.efeito.tenantId,
      userId: resultado.efeito.userId,
      papel: resultado.ator.papel,
      nomeUsuario: resultado.efeito.nomeUsuario,
      canal: (resultado.efeito.canal ?? "TELEGRAM") as ContextoAssistente["canal"],
      usuarioCanal: "",
      chatId: "",
      vinculoId: resultado.efeito.vinculoId ?? "",
      timezone: "America/Sao_Paulo",
    } satisfies ContextoAssistente
    const saida = await concluirCompraStandalone(
      ctxCompra,
      resultado.ator,
      resultado.acao,
      resultado.desfazer,
      resultado.agora,
    )
    if (resultado.desfazer && resultado.efeito.origem === "PAINEL" && saida && typeof saida === "object") {
      const comMarca = { ...saida, desfeitaVia: "painel" as const }
      await prismaDoTenant(resultado.efeito.tenantId).acaoAssistente.update({
        where: { id: resultado.acao.id },
        data: { resultado: comMarca },
      })
      return comMarca
    }
    return saida
  }
  if (
    resultado === "PREVIA_DESATUALIZADA"
    || resultado === "PREVIA_DESATUALIZADA_PEDIDO"
    || resultado === "PREVIA_DESATUALIZADA_PAGAMENTO"
  ) {
    throw conflito(
      "PREVIA_DESATUALIZADA",
      resultado === "PREVIA_DESATUALIZADA_PEDIDO" || resultado === "PREVIA_DESATUALIZADA_PAGAMENTO"
        ? "O pedido mudou. Solicite uma nova prévia."
        : "A lista mudou. Solicite uma nova prévia.",
    )
  }
  void efeito
  return resultado
}

export async function prepararAcao(ctx: ContextoAssistente, entrada: EntradaAcao, chavePreparo: string) {
  return transacaoDaAcao(ctx, async (tx) => {
    const ator = await validarAcessoDaAcao(tx, ctx)
    exigirPapelDaAcao(entrada.tipo, ator.papel)
    const anterior = await tx.acaoAssistente.findFirst({ where: { ...identidadeDaAcao(ctx), chavePreparo } })
    if (anterior) {
      if (!mesmaIntencaoDaAcao(anterior, entrada)) throw conflito("CHAVE_REUTILIZADA", "Esta chave já foi usada para outra ação.")
      return { acaoId: anterior.id, previa: anterior.previa, expiraEm: anterior.expiraEm, status: anterior.status }
    }
    const agora = new Date()
    const recentes = await tx.acaoAssistente.count({
      where: { vinculoId: ctx.vinculoId, createdAt: { gte: new Date(agora.getTime() - 60_000) } },
    })
    if (recentes >= 20) throw new ErroDeNegocio(429, "MUITAS_TENTATIVAS", "Aguarde um minuto e tente novamente.")
    if (entrada.tipo === "PEDIDO_MUDAR_STATUS") return prepararStatus(tx, ctx, entrada, ator, chavePreparo, agora)
    if (entrada.tipo === "PEDIDO_REGISTRAR_PAGAMENTO") return prepararPagamento(tx, ctx, entrada, chavePreparo, agora)
    if (entrada.tipo === "COMPRA_REGISTRAR") return prepararCompra(tx, ctx, entrada, ator, chavePreparo, agora)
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
    return gravarAcao(tx, ctx, entrada, chavePreparo, agora, previa)
  })
}

export async function resolverAcao(ctx: ContextoAssistente, acaoId: string, operacao: "confirmar" | "cancelar" | "desfazer") {
  const resultado = await transacaoDaAcao(ctx, async (tx) => {
    const identidade = identidadeDaAcao(ctx)
    const agoraLookup = new Date()
    const acao = acaoId === "ultima"
      ? await tx.acaoAssistente.findFirst({
          where: {
            ...identidade,
            status: "PENDENTE",
            expiraEm: { gt: agoraLookup },
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        })
      : await tx.acaoAssistente.findFirst({ where: { ...identidade, id: acaoId } })
    if (!acao) throw naoEncontrado("Ação")
    const ator = await validarAcessoDaAcao(tx, ctx)
    return executarOperacaoDaAcao(tx, efeitoDoChat(ctx), ator, acao, operacao)
  })
  return finalizarResultado(resultado)
}

/** Desfaz pelo painel com as mesmas regras/prazo do chat (ADR 0084 / #179). */
export async function desfazerAcaoPeloPainel(
  tenantId: string,
  ator: { userId: string; papel: PapelMembro; nome: string },
  acaoId: string,
) {
  const db = prismaDoTenant(tenantId)
  let resultado: unknown
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      resultado = await db.$transaction(async (tx) => {
        const acao = await tx.acaoAssistente.findFirst({ where: { id: acaoId } })
        if (!acao) throw naoEncontrado("Ação")
        if (!veTodasAsAcoesDoAssistente(ator.papel) && acao.userId !== ator.userId) throw semPermissao()
        const efeito: ContextoDeEfeito = {
          tenantId,
          userId: ator.userId,
          nomeUsuario: ator.nome,
          canal: null,
          vinculoId: acao.vinculoId,
          origem: "PAINEL",
        }
        return executarOperacaoDaAcao(tx, efeito, { userId: ator.userId, papel: ator.papel }, acao, "desfazer")
      }, { isolationLevel: "Serializable" })
      break
    } catch (erro) {
      if (!erro || typeof erro !== "object" || !("code" in erro) || !["P2002", "P2034"].includes(String(erro.code))) {
        throw erro
      }
      if (tentativa === 3) throw conflito("ACAO_CONCORRENTE", "A ação mudou. Tente novamente.")
    }
  }
  return finalizarResultado(resultado)
}

export { CINCO_MINUTOS, podeDesfazerAcaoDoAssistente, veTodasAsAcoesDoAssistente }
