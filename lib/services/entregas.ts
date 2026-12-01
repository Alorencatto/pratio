import { extrairEndereco, formatarEnderecoResumo, linkMapaEndereco } from "@/lib/domain/cliente"
import { hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { agruparEntregasDoDia, type ItemEntregaAgenda } from "@/lib/domain/entregas"
import { podeAcessarEntregas } from "@/lib/domain/permissoes"
import type { PapelMembro, StatusEntrega, StatusPedido } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosAtualizarEntrega } from "@/lib/schemas/entrega"
import { transicionarStatus } from "@/lib/services/pedidos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

type Ator = { userId: string | null; papel: PapelMembro }

const STATUS_VISIVEIS_ENTREGADOR: StatusPedido[] = ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"]

function statusEntregaDerivado(
  statusPedido: StatusPedido,
  statusRegistrado: StatusEntrega | null | undefined,
): StatusEntrega {
  if (statusRegistrado) return statusRegistrado
  if (statusPedido === "ENTREGUE") return "ENTREGUE"
  if (statusPedido === "SAIU_PARA_ENTREGA") return "EM_ROTA"
  return "AGUARDANDO"
}

export async function listarEntregasDoDia(
  tenantId: string,
  papel: PapelMembro,
  dataInformada?: ISODateString,
) {
  if (!podeAcessarEntregas(papel)) {
    throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Seu perfil não tem acesso à agenda de entregas.")
  }

  const db = prismaDoTenant(tenantId)
  const tenant = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: { timezone: true, taxaEntregaPadraoCentavos: true },
  })
  const data = dataInformada ?? hojeNoFuso(tenant.timezone)
  const dataBanco = paraDataDoBanco(data)

  const pedidos = await db.pedido.findMany({
    where: {
      dataEntrega: dataBanco,
      tipoEntrega: "ENTREGA",
      status:
        papel === "ENTREGADOR"
          ? { in: STATUS_VISIVEIS_ENTREGADOR }
          : { not: "CANCELADO" },
    },
    select: {
      id: true,
      numero: true,
      status: true,
      janelaInicio: true,
      janelaFim: true,
      enderecoEntrega: true,
      taxaEntregaCentavos: true,
      totalCentavos: true,
      observacoes: true,
      cliente: { select: { id: true, nome: true, telefone: true } },
      entrega: { select: { id: true, status: true, observacao: true } },
      itens: { select: { nomeSnapshot: true, quantidade: true }, orderBy: { id: "asc" } },
    },
    orderBy: [{ janelaInicio: "asc" }, { numero: "asc" }],
  })

  const itens: ItemEntregaAgenda[] = pedidos.map((p) => {
    const endereco = extrairEndereco(p.enderecoEntrega)
    return {
      pedidoId: p.id,
      entregaId: p.entrega?.id ?? null,
      numero: p.numero,
      statusPedido: p.status,
      statusEntrega: statusEntregaDerivado(p.status, p.entrega?.status),
      janelaInicio: p.janelaInicio,
      janelaFim: p.janelaFim,
      cliente: p.cliente,
      endereco,
      enderecoResumo: formatarEnderecoResumo(endereco),
      linkMapa: linkMapaEndereco(endereco),
      taxaEntregaCentavos: p.taxaEntregaCentavos,
      totalCentavos: p.totalCentavos,
      observacaoEntrega: p.entrega?.observacao ?? null,
      observacaoPedido: p.observacoes ?? null,
      itensResumo: p.itens.map((i) => `${i.quantidade} × ${i.nomeSnapshot}`).join(", "),
    }
  })

  const { grupos, resumo } = agruparEntregasDoDia(itens)
  return {
    data,
    taxaEntregaPadraoCentavos: tenant.taxaEntregaPadraoCentavos,
    resumo,
    grupos,
    itens,
  }
}

/**
 * Atualiza uma entrega respeitando estritamente a máquina de estados de `Pedido` (seção 10.9).
 * Aceita tanto `Entrega.id` quanto `Pedido.id` (para pedidos de entrega ainda sem linha em `entregas`).
 */
export async function atualizarEntrega(
  tenantId: string,
  ator: Ator,
  id: string,
  dados: DadosAtualizarEntrega,
) {
  if (!podeAcessarEntregas(ator.papel)) {
    throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Seu perfil não pode atualizar entregas.")
  }

  const db = prismaDoTenant(tenantId)
  const entregaExistente = await db.entrega.findFirst({
    where: { id },
    select: { id: true, pedidoId: true, status: true, observacao: true },
  })
  const pedidoId = entregaExistente?.pedidoId ?? id
  const pedido = await db.pedido.findFirst({
    where: { id: pedidoId, tipoEntrega: "ENTREGA" },
    select: { id: true, numero: true, status: true, entrega: { select: { id: true, status: true, observacao: true } } },
  })
  if (!pedido) throw naoEncontrado("Entrega")
  if (pedido.status === "CANCELADO") {
    throw new ErroDeNegocio(409, "PEDIDO_CANCELADO", "Não é possível atualizar a entrega de um pedido cancelado.")
  }

  if (dados.status === "EM_ROTA" && pedido.status !== "SAIU_PARA_ENTREGA") {
    await transicionarStatus(tenantId, ator, pedido.id, "SAIU_PARA_ENTREGA")
  } else if (dados.status === "ENTREGUE" && pedido.status !== "ENTREGUE") {
    await transicionarStatus(tenantId, ator, pedido.id, "ENTREGUE")
  } else if (dados.status === "AGUARDANDO") {
    if (pedido.status === "SAIU_PARA_ENTREGA") {
      await transicionarStatus(tenantId, ator, pedido.id, "PRONTO")
    } else if (pedido.status !== "PRONTO") {
      throw new ErroDeNegocio(
        409,
        "TRANSICAO_INVALIDA",
        "Só é possível voltar para aguardando a partir de um pedido pronto ou em rota.",
      )
    }
  } else if (dados.status === "FALHOU") {
    if (pedido.status !== "SAIU_PARA_ENTREGA") {
      throw new ErroDeNegocio(
        409,
        "TRANSICAO_INVALIDA",
        "Só é possível registrar tentativa falha quando o pedido saiu para entrega.",
      )
    }
  }

  const precisaUpsert =
    dados.observacao !== undefined || dados.status === "FALHOU" || (dados.status === "AGUARDANDO" && pedido.status === "PRONTO")

  if (precisaUpsert) {
    const statusParaGravar: StatusEntrega =
      dados.status === "FALHOU"
        ? "FALHOU"
        : dados.status === "AGUARDANDO"
          ? "AGUARDANDO"
          : statusEntregaDerivado(pedido.status, pedido.entrega?.status)
    await db.entrega.upsert({
      where: { pedidoId: pedido.id },
      create: {
        tenantId,
        pedidoId: pedido.id,
        status: statusParaGravar,
        observacao: dados.observacao ?? null,
      },
      update: {
        ...(dados.status === "FALHOU" || dados.status === "AGUARDANDO" ? { status: statusParaGravar } : {}),
        ...(dados.observacao !== undefined ? { observacao: dados.observacao } : {}),
      },
    })
  }

  const atualizado = await db.pedido.findFirstOrThrow({
    where: { id: pedido.id },
    select: {
      id: true,
      numero: true,
      status: true,
      entrega: { select: { id: true, status: true, saiuEm: true, entregueEm: true, observacao: true } },
    },
  })

  return {
    pedidoId: atualizado.id,
    numero: atualizado.numero,
    statusPedido: atualizado.status,
    entrega: atualizado.entrega,
  }
}
