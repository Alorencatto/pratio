import type { ContextoTenant } from "@/lib/auth/contexto"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { conteudoDaEtiquetaDoPedido } from "@/lib/domain/etiqueta-do-pedido"
import { LIMITE_ETIQUETAS_POR_PDF } from "@/lib/domain/quantidade-etiquetas"
import type { StatusPedido, TipoEntrega } from "@/lib/generated/prisma/enums"
import type { Prisma } from "@/lib/generated/prisma/client"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant, type PrismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { carregarMarcaDaEtiqueta } from "./rotulagem"
import { desenharPdfDasEtiquetasDePedido, prepararEtiquetasDePedido, type FormatoEtiquetaPedido } from "./pdf-etiquetas-de-pedido"

export const PAPEIS_DE_ETIQUETAS_DE_PEDIDO = ["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"] as const

type Filtros = { data?: ISODateString; tipoEntrega?: TipoEntrega; status?: StatusPedido }

function excedeuLimite() {
  return new ErroDeNegocio(422, "LIMITE_ETIQUETAS", "O PDF pode ter até 100 etiquetas, incluindo continuações. Filtre os pedidos por tipo de entrega ou status.")
}

async function escopoDeEtiquetas(db: PrismaDoTenant, contexto: ContextoTenant, hoje: ISODateString): Promise<Prisma.PedidoWhereInput | null> {
  if (contexto.papel !== "ENTREGADOR") return {}
  const { tenantId, userId } = contexto
  const membro = await db.membership.findFirst({ where: { tenantId, userId, ativo: true }, select: { id: true } })
  if (!membro) return null
  return {
    dataEntrega: paraDataDoBanco(hoje),
    tipoEntrega: "ENTREGA",
    entrega: { is: { tenantId, entregadorMembershipId: membro.id } },
  }
}

export async function podeImprimirEtiquetaDoPedido(contexto: ContextoTenant, id: string, hoje: ISODateString) {
  if (contexto.papel !== "ENTREGADOR") return true
  const db = prismaDoTenant(contexto.tenantId)
  const escopo = await escopoDeEtiquetas(db, contexto, hoje)
  return escopo !== null && Boolean(await db.pedido.findFirst({ where: { id, ...escopo }, select: { id: true } }))
}

export async function gerarEtiquetasDePedido(
  contexto: ContextoTenant,
  formato: FormatoEtiquetaPedido,
  selecao: { id: string } | Filtros,
) {
  const { tenantId } = contexto
  const db = prismaDoTenant(tenantId)
  const negocio = await db.tenant.findUnique({
    where: { id: tenantId },
    select: { nome: true, corPrimaria: true, logoChave: true, timezone: true, mostrarPagamentoNaEtiqueta: true },
  })
  if (!negocio) throw naoEncontrado("Negócio")
  const hoje = hojeNoFuso(negocio.timezone)
  const escopo = await escopoDeEtiquetas(db, contexto, hoje)
  if (!escopo) throw naoEncontrado("Entrega")
  const filtro: Prisma.PedidoWhereInput = "id" in selecao
    ? { id: selecao.id }
    : {
        dataEntrega: paraDataDoBanco(selecao.data ?? hoje),
        tipoEntrega: selecao.tipoEntrega,
        status: selecao.status,
      }
  const pedidos = await db.pedido.findMany({
    where: { status: { not: "CANCELADO" }, cliente: { tenantId }, AND: [escopo, filtro] },
    orderBy: [{ janelaInicio: { sort: "asc", nulls: "last" } }, { entrega: { ordemRota: "asc" } }, { numero: "asc" }],
    take: LIMITE_ETIQUETAS_POR_PDF + 1,
    select: {
      numero: true,
      tipoEntrega: true,
      dataEntrega: true,
      janelaInicio: true,
      janelaFim: true,
      enderecoEntrega: true,
      observacoes: true,
      totalCentavos: true,
      cliente: { select: { nome: true } },
      itens: {
        where: { tenantId },
        orderBy: { id: "asc" },
        select: { quantidade: true, nomeSnapshot: true, observacao: true },
      },
      pagamentos: { where: { tenantId, status: "CONFIRMADO" }, select: { valorCentavos: true } },
    },
  })
  if (!pedidos.length) throw naoEncontrado("Pedido")
  if (pedidos.length > LIMITE_ETIQUETAS_POR_PDF) throw excedeuLimite()
  const etiquetas = prepararEtiquetasDePedido(pedidos.map((pedido) => ({
    numero: pedido.numero,
    linhas: conteudoDaEtiquetaDoPedido({ ...pedido, dataEntrega: daDataDoBanco(pedido.dataEntrega) }, negocio.mostrarPagamentoNaEtiqueta),
  })))
  if (!("id" in selecao) && etiquetas.length > LIMITE_ETIQUETAS_POR_PDF) throw excedeuLimite()
  const marca = await carregarMarcaDaEtiqueta(tenantId, negocio, "colorida")
  return desenharPdfDasEtiquetasDePedido(etiquetas, negocio.nome, marca, formato)
}
