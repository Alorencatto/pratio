import { unirAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export type ListaDoComparativo = {
  id: string
  titulo: string
  versao: number
}

/** Listas do tenant da sessão para filtrar o comparativo. */
export async function listarListasDoComparativo(tenantId: string): Promise<ListaDoComparativo[]> {
  const db = prismaDoTenant(tenantId)
  return db.listaCompras.findMany({
    orderBy: [{ periodoDe: "desc" }, { versao: "desc" }, { id: "desc" }],
    take: 50,
    select: { id: true, titulo: true, versao: true },
  })
}

async function listaDoTenant(tenantId: string, listaId: string) {
  const db = prismaDoTenant(tenantId)
  const lista = await db.listaCompras.findFirst({
    where: { id: listaId },
    select: {
      id: true,
      itens: { select: { insumoId: true, insumo: { select: { nome: true } } } },
    },
  })
  if (!lista) throw naoEncontrado("Lista de compras")
  return lista
}

/** IDs dos insumos da lista, sempre no tenant da sessão. */
export async function idsDosInsumosDaLista(tenantId: string, listaId: string): Promise<string[]> {
  const lista = await listaDoTenant(tenantId, listaId)
  return lista.itens.map((item) => item.insumoId)
}

/** Nomes para a coleta direcionada: o alimento digitado e/ou os itens da lista. */
export async function alimentosDaSelecaoDeCompras(
  tenantId: string,
  selecao: { alimento?: string; listaId?: string },
): Promise<string[]> {
  const nomes: string[] = []
  if (selecao.alimento) nomes.push(selecao.alimento)
  if (selecao.listaId) {
    const lista = await listaDoTenant(tenantId, selecao.listaId)
    nomes.push(...lista.itens.map((item) => item.insumo.nome))
  }
  const alimentos = unirAlimentos(nomes)
  if (!alimentos.length) {
    throw new ErroDeNegocio(400, "SELECAO_VAZIA", "Informe um alimento ou uma lista com itens.")
  }
  return alimentos
}
