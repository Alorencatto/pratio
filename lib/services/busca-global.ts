import {
  LIMITE_POR_GRUPO_BUSCA,
  digitosDaBusca,
  numeroDoPedidoNaBusca,
  podeBuscarClientes,
  podeVerTelefoneNaBusca,
  resultadoBuscaVazio,
  termoDeBuscaNormalizado,
  type ResultadoBuscaGlobal,
} from "@/lib/domain/busca-global"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const STATUS_DO_ENTREGADOR: StatusPedido[] = ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"]

/**
 * Busca pedido, cliente e produto do tenant da sessão (RF-512).
 * A projeção omite telefone, cadastro de clientes e qualquer valor em dinheiro
 * quando o papel não pode vê-los (D45, D50).
 */
export async function buscarNoPainel(
  tenantId: string,
  papel: PapelMembro,
  termoBruto: string,
): Promise<ResultadoBuscaGlobal> {
  const termo = termoDeBuscaNormalizado(termoBruto)
  if (!termo) return resultadoBuscaVazio()

  const db = prismaDoTenant(tenantId)
  const verTelefone = podeVerTelefoneNaBusca(papel)
  const buscarClientes = podeBuscarClientes(papel)
  const numero = numeroDoPedidoNaBusca(termo)
  const digitos = digitosDaBusca(termo)

  const filtroPedido = {
    ...(papel === "ENTREGADOR"
      ? { tipoEntrega: "ENTREGA" as const, status: { in: STATUS_DO_ENTREGADOR } }
      : {}),
    OR: [
      ...(numero ? [{ numero }] : []),
      { cliente: { nome: { contains: termo, mode: "insensitive" as const } } },
      ...(verTelefone && digitos.length >= 3
        ? [{ cliente: { telefone: { contains: digitos } } }]
        : []),
    ],
  }

  const [pedidos, clientes, produtos] = await Promise.all([
    db.pedido.findMany({
      where: filtroPedido,
      select: {
        id: true,
        numero: true,
        cliente: { select: { nome: true, telefone: verTelefone } },
      },
      orderBy: [{ numero: "desc" }, { id: "desc" }],
      take: LIMITE_POR_GRUPO_BUSCA,
    }),
    buscarClientes
      ? db.cliente.findMany({
          where: {
            ativo: true,
            OR: [
              { nome: { contains: termo, mode: "insensitive" } },
              ...(digitos ? [{ telefone: { contains: digitos } }] : []),
            ],
          },
          select: { id: true, nome: true, telefone: true },
          orderBy: [{ nome: "asc" }, { id: "asc" }],
          take: LIMITE_POR_GRUPO_BUSCA,
        })
      : Promise.resolve([]),
    db.produto.findMany({
      where: { ativo: true, nome: { contains: termo, mode: "insensitive" } },
      select: { id: true, nome: true },
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      take: LIMITE_POR_GRUPO_BUSCA,
    }),
  ])

  return {
    pedidos: pedidos.map((pedido) => ({
      id: pedido.id,
      numero: pedido.numero,
      clienteNome: pedido.cliente.nome,
      clienteTelefone: verTelefone ? (pedido.cliente.telefone ?? null) : null,
    })),
    clientes: clientes.map((cliente) => ({
      id: cliente.id,
      nome: cliente.nome,
      telefone: cliente.telefone,
    })),
    produtos: produtos.map((produto) => ({ id: produto.id, nome: produto.nome })),
  }
}
