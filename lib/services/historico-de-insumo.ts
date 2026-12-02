import { variacaoDePreco } from "@/lib/domain/variacao-de-preco"
import { naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function listarHistoricoDeInsumo(tenantId: string, insumoId: string, cursor?: string) {
  const db = prismaDoTenant(tenantId)
  const insumo = await db.insumo.findFirst({ where: { id: insumoId }, select: { unidadeBase: true } })
  if (!insumo) throw naoEncontrado("Insumo")
  const where = { insumoId }
  if (cursor && !await db.insumoPrecoHistorico.findFirst({ where: { ...where, id: cursor }, select: { id: true } })) {
    throw naoEncontrado("Registro de preço")
  }
  const registros = await db.insumoPrecoHistorico.findMany({
    where, orderBy: [{ registradoEm: "desc" }, { id: "desc" }], take: 31,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, unidadeBase: true, registradoEm: true, embalagemQtde: true, embalagemPrecoCentavos: true, custoPorUnidadeBaseCentavos: true, origem: true },
  })
  const itens = registros.slice(0, 30).map((registro, indice) => {
    const anterior = registros[indice + 1]
    return {
      ...registro,
      registradoEm: registro.registradoEm.toISOString(),
      embalagemQtde: registro.embalagemQtde.toString(),
      custoPorUnidadeBaseCentavos: registro.custoPorUnidadeBaseCentavos.toString(),
      variacao: anterior && registro.unidadeBase && registro.unidadeBase === anterior.unidadeBase ? variacaoDePreco(anterior.custoPorUnidadeBaseCentavos.toString(), registro.custoPorUnidadeBaseCentavos.toString()) : null,
    }
  })
  return { unidadeBase: insumo.unidadeBase, itens, proximoCursor: registros.length > 30 ? itens.at(-1)!.id : null }
}
