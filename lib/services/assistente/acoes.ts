import type { ContextoAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, paraDataDoBanco } from "@/lib/domain/datas"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { marcarCompradosNaTransacao } from "@/lib/services/listas-compras"

import {
  type AtorAcao,
  CINCO_MINUTOS,
  type EntradaAcao,
  exigirPapelDaAcao,
  gravarAcao,
  identidadeDaAcao,
  mesmaIntencaoDaAcao,
  transacaoDaAcao,
  validarAcessoDaAcao,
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
}

function ehSinalCompra(valor: unknown): valor is SinalCompra {
  return Boolean(valor && typeof valor === "object" && "__compra" in valor && (valor as SinalCompra).__compra)
}

const normalizar = (valor: string) => valor.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR")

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
    exigirPapelDaAcao(acao.tipo, ator.papel)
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
    if (acao.tipo === "PEDIDO_MUDAR_STATUS") return concluirStatus(tx, ctx, ator, acao, desfazer, agora)
    if (acao.tipo === "PEDIDO_REGISTRAR_PAGAMENTO") return concluirPagamento(tx, ctx, ator, acao, desfazer, agora)
    if (acao.tipo === "COMPRA_REGISTRAR") {
      // Compra usa transações próprias; sai da tx da ação via sinal.
      const sinal: SinalCompra = { __compra: true, acao, ator, desfazer, agora }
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
    const resultadoLista = { status, listaId: previa.listaId, texto: desfazer ? "Marcação desfeita." : "Lista de compras atualizada." }
    await tx.auditLog.create({ data: {
      tenantId: ctx.tenantId, userId: ctx.userId, entidade: "ListaCompras", entidadeId: previa.listaId,
      acao: desfazer ? "DESFAZER_MARCACAO" : "MARCAR_COMPRADOS",
      antes: { itens: antes }, depois: { itens: depois, origem: "ASSISTENTE", canal: ctx.canal, vinculoId: ctx.vinculoId, acaoId },
    } })
    await tx.acaoAssistente.update({
      where: { id: acao.id }, data: desfazer ? { status } : { status, resultado: resultadoLista, executadaEm: agora },
    })
    return resultadoLista
  })
  if (ehSinalCompra(resultado)) {
    return concluirCompraStandalone(
      ctx,
      resultado.ator,
      resultado.acao,
      resultado.desfazer,
      resultado.agora,
    )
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
  return resultado
}
