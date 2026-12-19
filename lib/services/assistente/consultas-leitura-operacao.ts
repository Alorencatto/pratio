import type { ContextoConsultaAssistente } from "@/lib/auth/assistente"
import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { podeAcessarProducao } from "@/lib/domain/permissoes"
import type { EventoNotificacao } from "@/lib/generated/prisma/enums"
import { naoEncontrado, semPermissao } from "@/lib/http/erros"
import { obterMarcacoesDoPeriodo } from "@/lib/services/marcacoes-producao"
import { montarMensagem } from "@/lib/services/mensagens-de-pedido"
import { obterOrdemDoDia } from "@/lib/services/ordens-producao"
import { obterPixDoPedido } from "@/lib/services/pix-do-pedido"
import { obterOrdensDoPeriodo } from "@/lib/services/producao-quadro"

import { exigirModulo, exigirPapel, idDoPedidoPorNumero, serializarMapaPeriodo } from "./consultas-leitura-comum"

export async function consultaOrdemDoDia(ctx: ContextoConsultaAssistente, dataInformada?: ISODateString) {
  if (!podeAcessarProducao(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const data = dataInformada ?? hojeNoFuso(ctx.timezone)
  const dados = await obterOrdemDoDia(ctx.tenantId, data)
  return {
    dados: dados ?? { data, ordem: null },
    texto: dados ? `Ordem de produção de ${data}.` : `Não há ordem de produção em ${data}.`,
  }
}

export async function consultaOrdensPeriodo(
  ctx: ContextoConsultaAssistente,
  periodo: { inicio: ISODateString; fim?: ISODateString },
) {
  if (!podeAcessarProducao(ctx.papel)) throw semPermissao()
  await exigirModulo(ctx, "ESTOQUE")
  const de = periodo.inicio
  const ate = periodo.fim ?? periodo.inicio
  const mapa = await obterOrdensDoPeriodo(ctx.tenantId, { de, ate, incluirPendentes: false })
  const dias = serializarMapaPeriodo(mapa)
  return {
    dados: { de, ate, dias },
    texto: dias.length ? `${dias.length} dia(s) com ordem de produção.` : "Nenhuma ordem neste período.",
  }
}

export async function consultaMarcacoesPeriodo(
  ctx: ContextoConsultaAssistente,
  periodo: { inicio: ISODateString; fim?: ISODateString },
) {
  if (!podeAcessarProducao(ctx.papel)) throw semPermissao()
  const de = periodo.inicio
  const ate = periodo.fim ?? periodo.inicio
  const mapa = await obterMarcacoesDoPeriodo(ctx.tenantId, { de, ate, incluirPendentes: false })
  const dias = serializarMapaPeriodo(mapa)
  return {
    dados: { de, ate, dias },
    texto: dias.length ? `${dias.length} dia(s) com marcação de produção.` : "Nenhuma marcação neste período.",
  }
}

export async function consultaPixPedido(ctx: ContextoConsultaAssistente, numero: number) {
  exigirPapel(ctx.papel, ["DONO", "GERENTE", "ATENDENTE"])
  const pedidoId = await idDoPedidoPorNumero(ctx.tenantId, numero)
  const dados = await obterPixDoPedido(ctx.tenantId, pedidoId)
  if (!dados) throw naoEncontrado("Pedido")
  const pix = dados.pix ? `Pix copia e cola gerado para o saldo.` : "Sem Pix disponível para este pedido."
  return { dados, texto: `Pedido #${dados.numero}. ${pix}` }
}

export async function consultaMensagemPedido(
  ctx: ContextoConsultaAssistente,
  filtros: { numero: number; evento: EventoNotificacao },
) {
  exigirPapel(ctx.papel, ["DONO", "GERENTE", "ATENDENTE"])
  const pedidoId = await idDoPedidoPorNumero(ctx.tenantId, filtros.numero)
  const dados = await montarMensagem(ctx.tenantId, pedidoId, filtros.evento)
  return { dados: { texto: dados.texto, href: dados.href, destino: dados.destino }, texto: dados.texto }
}
