import type { Prisma } from "@/lib/generated/prisma/client"
import { naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "@/lib/services/auditoria"
import type { ItemExternoPendente } from "@/lib/services/integracoes/ifood/mapear-pedido"

export async function listarMapeamentosIfood(tenantId: string, soSemProduto = false) {
  return prismaDoTenant(tenantId).mapeamentoItemExterno.findMany({
    where: { canal: "IFOOD", ...(soSemProduto ? { produtoId: null } : {}) },
    include: { produto: { select: { id: true, nome: true } } },
    orderBy: [{ produtoId: "asc" }, { nomeExterno: "asc" }],
  })
}

export async function gravarMapeamentoIfood(
  tenantId: string,
  userId: string,
  entrada: { idItemExterno: string; nomeExterno?: string; produtoId: string | null },
) {
  const db = prismaDoTenant(tenantId)
  if (entrada.produtoId) {
    const produto = await db.produto.findFirst({
      where: { id: entrada.produtoId, ativo: true },
      select: { id: true, nome: true, precoVendaCentavos: true, custoDiretoCentavos: true, custoIndiretoCentavos: true, custoTotalCentavos: true },
    })
    if (!produto) throw naoEncontrado("Produto")
  }

  const mapeamento = await db.mapeamentoItemExterno.upsert({
    where: {
      tenantId_canal_idItemExterno: {
        tenantId,
        canal: "IFOOD",
        idItemExterno: entrada.idItemExterno,
      },
    },
    create: {
      tenantId,
      canal: "IFOOD",
      idItemExterno: entrada.idItemExterno,
      nomeExterno: entrada.nomeExterno ?? entrada.idItemExterno,
      produtoId: entrada.produtoId,
    },
    update: {
      produtoId: entrada.produtoId,
      ...(entrada.nomeExterno ? { nomeExterno: entrada.nomeExterno } : {}),
    },
  })

  if (entrada.produtoId) {
    await aplicarMapeamentoEmPedidosAbertos(tenantId, entrada.idItemExterno, entrada.produtoId)
  }

  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "MapeamentoItemExterno",
    entidadeId: mapeamento.id,
    acao: "ATUALIZAR",
    depois: { idItemExterno: entrada.idItemExterno, produtoId: entrada.produtoId },
  })
  return mapeamento
}

async function aplicarMapeamentoEmPedidosAbertos(tenantId: string, idItemExterno: string, produtoId: string) {
  const db = prismaDoTenant(tenantId)
  const pedidos = await db.pedido.findMany({
    where: {
      canal: "IFOOD",
      status: { notIn: ["ENTREGUE", "CANCELADO"] },
    },
    select: { id: true, itensExternosPendentes: true },
  })

  const produto = await db.produto.findFirstOrThrow({
    where: { id: produtoId },
    select: {
      id: true,
      nome: true,
      clienteId: true,
      precoVendaCentavos: true,
      custoDiretoCentavos: true,
      custoIndiretoCentavos: true,
      custoTotalCentavos: true,
    },
  })

  for (const pedido of pedidos) {
    const pendentes = (pedido.itensExternosPendentes as ItemExternoPendente[] | null) ?? []
    const casados = pendentes.filter((p) => p.idItemExterno === idItemExterno)
    if (!casados.length) continue
    const restantes = pendentes.filter((p) => p.idItemExterno !== idItemExterno)

    await db.$transaction(async (tx) => {
      for (const item of casados) {
        const custoDireto = Math.round(produto.custoDiretoCentavos.toNumber())
        const custoIndireto = Math.round(produto.custoIndiretoCentavos.toNumber())
        await tx.pedidoItem.create({
          data: {
            tenantId,
            pedidoId: pedido.id,
            produtoId: produto.id,
            nomeSnapshot: produto.nome,
            quantidade: item.quantidade,
            precoUnitarioCentavos: item.precoUnitarioCentavos,
            custoDiretoUnitarioCentavos: custoDireto,
            custoIndiretoUnitarioCentavos: custoIndireto,
            custoUnitarioCentavos: custoDireto + custoIndireto,
            totalCentavos: item.quantidade * item.precoUnitarioCentavos,
            observacao: item.observacao,
          },
        })
      }
      const itens = await tx.pedidoItem.findMany({ where: { pedidoId: pedido.id } })
      const custoDiretoCentavos = itens.reduce((s, i) => s + i.quantidade * i.custoDiretoUnitarioCentavos, 0)
      const custoIndiretoCentavos = itens.reduce((s, i) => s + i.quantidade * i.custoIndiretoUnitarioCentavos, 0)
      await tx.pedido.update({
        where: { id: pedido.id },
        data: {
          itensExternosPendentes: restantes as unknown as Prisma.InputJsonValue,
          custoDiretoCentavos,
          custoIndiretoCentavos,
          custoTotalCentavos: custoDiretoCentavos + custoIndiretoCentavos,
        },
      })
      await tx.pedidoEvento.create({
        data: {
          tenantId,
          pedidoId: pedido.id,
          tipo: "EDICAO",
          descricao: `Item externo ${idItemExterno} mapeado para produto`,
        },
      })
    })
  }
}
