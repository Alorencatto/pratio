import { daDataDoBanco, paraDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"
import { alertaDeValidade } from "@/lib/domain/lotes-estoque"
import { naoEncontrado } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function listarLotesDeEstoque(tenantId: string, hoje: ISODateString, item?: { id: string; produto: boolean }) {
  const lotes = await prismaDoTenant(tenantId).loteEstoque.findMany({
    where: {
      quantidade: { gt: 0 },
      ...(item ? (item.produto ? { produtoId: item.id } : { insumoId: item.id })
        : { validade: { lte: paraDataDoBanco(somarDias(hoje, 7)) } }),
    },
    orderBy: [{ validade: "asc" }, { criadoEm: "asc" }, { id: "asc" }],
    select: {
      id: true, insumoId: true, produtoId: true, quantidade: true, validade: true, codigo: true,
      ordemProducaoId: true,
      insumo: { select: { nome: true, unidadeBase: true } },
      produto: { select: { nome: true } },
    },
  })
  return lotes.map(({ insumo, produto, validade, quantidade, ...lote }) => {
    const data = validade && daDataDoBanco(validade)
    return {
      ...lote, validade: data, quantidade: quantidade.toString(),
      nome: insumo?.nome ?? produto!.nome, unidade: insumo?.unidadeBase ?? "UN",
      alerta: data && alertaDeValidade(data, hoje),
    }
  })
}

export async function obterValidadeParaEtiqueta(tenantId: string, produtoId: string, loteId: string) {
  const db = prismaDoTenant(tenantId)
  const lote = await db.loteEstoque.findFirst({
    where: { id: loteId, produtoId, tipoItem: "PRODUTO", ordemProducaoId: { not: null }, validade: { not: null } },
    select: { validade: true, codigo: true, ordemProducaoId: true },
  })
  if (!lote?.validade) throw naoEncontrado("Lote de produção com validade")
  const ordem = lote.ordemProducaoId
    ? await db.ordemProducao.findFirst({
        where: { id: lote.ordemProducaoId },
        select: { data: true },
      })
    : null
  return {
    validade: daDataDoBanco(lote.validade),
    codigo: lote.codigo,
    fabricacao: ordem ? daDataDoBanco(ordem.data) : null,
  }
}
