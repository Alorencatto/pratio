import { Prisma } from "@/lib/generated/prisma/client"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/**
 * RF-703 / seção 16 (#30): anonimiza dados pessoais do cliente atendendo solicitação do titular,
 * sem apagar pedidos nem agregados financeiros do produtor. Restrito a Dono ou Gerente.
 */
export async function anonimizarCliente(
  tenantId: string,
  ator: { userId: string; papel: PapelMembro },
  clienteId: string,
  motivo: string,
) {
  if (!["DONO", "GERENTE"].includes(ator.papel)) {
    throw new ErroDeNegocio(403, "SEM_PERMISSAO", "Somente Dono ou Gerente pode anonimizar dados de cliente.")
  }

  const db = prismaDoTenant(tenantId)
  const cliente = await db.cliente.findFirst({
    where: { id: clienteId },
    select: { id: true, ativo: true },
  })
  if (!cliente) throw naoEncontrado("Cliente")

  const sufixo = cliente.id.slice(-6)
  const resultado = await db.$transaction(async (tx) => {
    const enderecosRemovidos = await tx.clienteEndereco.deleteMany({
      where: { clienteId: cliente.id },
    })
    const pedidosAtualizados = await tx.pedido.updateMany({
      where: { clienteId: cliente.id },
      data: { enderecoEntrega: Prisma.DbNull, observacoes: null },
    })
    await tx.cliente.update({
      where: { id: cliente.id },
      data: {
        nome: `Cliente anonimizado #${sufixo}`,
        telefone: `anonimizado:${cliente.id}`,
        email: null,
        documento: null,
        observacoes: null,
        tags: [],
        aceitaMarketing: false,
        ativo: false,
      },
    })
    return {
      enderecosRemovidos: enderecosRemovidos.count,
      pedidosAnonimizados: pedidosAtualizados.count,
    }
  })

  await registrarAuditoria({
    tenantId,
    userId: ator.userId,
    entidade: "Cliente",
    entidadeId: cliente.id,
    acao: "ANONIMIZAR_TITULAR",
    depois: {
      motivo: motivo.trim().slice(0, 300),
      enderecosRemovidos: resultado.enderecosRemovidos,
      pedidosAnonimizados: resultado.pedidosAnonimizados,
    },
  })

  return { ok: true, clienteId: cliente.id, ...resultado }
}
