import type { ContextoConsultaAssistente } from "@/lib/auth/assistente"
import type { ISODateString } from "@/lib/domain/datas"
import type { Modulo, PapelMembro } from "@/lib/generated/prisma/enums"
import { naoEncontrado, semPermissao } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export function exigirPapel(papel: PapelMembro, permitido: readonly PapelMembro[]) {
  if (!permitido.includes(papel)) throw semPermissao()
}

async function modulosDoContexto(ctx: ContextoConsultaAssistente): Promise<Modulo[]> {
  if (ctx.modulos) return ctx.modulos
  const linhas = await prismaDoTenant(ctx.tenantId).tenantModulo.findMany({
    where: { ativo: true },
    select: { modulo: true },
  })
  return linhas.map((linha) => linha.modulo)
}

export async function exigirModulo(ctx: ContextoConsultaAssistente, modulo: Modulo) {
  const modulos = await modulosDoContexto(ctx)
  if (!modulos.includes(modulo)) throw semPermissao()
}

export async function idDoPedidoPorNumero(tenantId: string, numero: number) {
  const pedido = await prismaDoTenant(tenantId).pedido.findFirst({
    where: { numero },
    select: { id: true },
  })
  if (!pedido) throw naoEncontrado("Pedido")
  return pedido.id
}

export function serializarMapaPeriodo<T>(mapa: Map<ISODateString, Map<string, T>>) {
  return [...mapa.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([data, itens]) => ({
      data,
      itens: [...itens.entries()].map(([produtoId, valor]) =>
        typeof valor === "object" && valor !== null
          ? { produtoId, ...valor }
          : { produtoId, quantidadeProduzida: valor },
      ),
    }))
}
