import type { ContextoAssistente } from "@/lib/auth/assistente"
import { conflito } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import type { AtorAcao, OrigemResolucao } from "./acoes-nucleo"
import { concluirCompraStandalone } from "./acoes-compra"
import { concluirListaGerarStandalone } from "./acoes-lista-gerar"
import { concluirCriacaoPedidoStandalone } from "./acoes-pedido-criar"

export type ContextoDeEfeito = {
  tenantId: string
  userId: string
  nomeUsuario: string
  canal?: string | null
  vinculoId?: string | null
  origem: OrigemResolucao
}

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

type SinalCriarPedido = {
  __criarPedido: true
  acao: { id: string; previa: unknown }
  ator: AtorAcao
  agora: Date
  efeito: ContextoDeEfeito
}

type SinalListaGerar = {
  __listaGerar: true
  acao: { id: string; previa: unknown }
  ator: AtorAcao
  agora: Date
  efeito: ContextoDeEfeito
}

function ehSinalCompra(valor: unknown): valor is SinalCompra {
  return Boolean(valor && typeof valor === "object" && "__compra" in valor && (valor as SinalCompra).__compra)
}

function ehSinalCriarPedido(valor: unknown): valor is SinalCriarPedido {
  return Boolean(
    valor && typeof valor === "object" && "__criarPedido" in valor && (valor as SinalCriarPedido).__criarPedido,
  )
}

function ehSinalListaGerar(valor: unknown): valor is SinalListaGerar {
  return Boolean(
    valor && typeof valor === "object" && "__listaGerar" in valor && (valor as SinalListaGerar).__listaGerar,
  )
}

function contextoDoEfeito(efeito: ContextoDeEfeito, papel: AtorAcao["papel"]): ContextoAssistente {
  return {
    tenantId: efeito.tenantId,
    userId: efeito.userId,
    papel,
    nomeUsuario: efeito.nomeUsuario,
    canal: (efeito.canal ?? "TELEGRAM") as ContextoAssistente["canal"],
    usuarioCanal: "",
    chatId: "",
    vinculoId: efeito.vinculoId ?? "",
    timezone: "America/Sao_Paulo",
  }
}

export async function finalizarResultado(resultado: unknown, efeito?: ContextoDeEfeito) {
  if (ehSinalCriarPedido(resultado)) {
    return concluirCriacaoPedidoStandalone(
      contextoDoEfeito(resultado.efeito, resultado.ator.papel),
      resultado.ator,
      resultado.acao,
      resultado.agora,
    )
  }
  if (ehSinalListaGerar(resultado)) {
    return concluirListaGerarStandalone(
      contextoDoEfeito(resultado.efeito, resultado.ator.papel),
      resultado.ator,
      resultado.acao,
      resultado.agora,
    )
  }
  if (ehSinalCompra(resultado)) {
    const saida = await concluirCompraStandalone(
      contextoDoEfeito(resultado.efeito, resultado.ator.papel),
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
