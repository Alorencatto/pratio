import type { Prisma } from "@/lib/generated/prisma/client"
import { margemReal } from "@/lib/domain/preco"
import type { FiltrosProdutos } from "@/lib/schemas/produto"
import { obterConfigFinanceira } from "@/lib/services/config-financeira"
import { margensRealizadasDosProdutos } from "@/lib/services/custo-realizado"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const n = (value: Prisma.Decimal | number | null | undefined): number =>
  value === null || value === undefined ? 0 : typeof value === "number" ? value : value.toNumber()

export async function listarProdutos(tenantId: string, filtros: FiltrosProdutos, verCusto: boolean) {
  const db = prismaDoTenant(tenantId)
  const where = {
    ...(filtros.ativo === "todos" ? {} : { ativo: filtros.ativo === "true" }),
    ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" as const } } : {}),
    ...(filtros.semCliente === "true" ? { clienteId: null } : filtros.clienteId ? { clienteId: filtros.clienteId } : {}),
  }
  const [linhas, config, total] = await Promise.all([
    db.produto.findMany({
      where,
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      take: filtros.limite + 1,
      ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
      include: {
        categoria: { select: { id: true, nome: true } },
        cliente: { select: { id: true, nome: true } },
      },
    }),
    verCusto ? obterConfigFinanceira(tenantId) : Promise.resolve(null),
    db.produto.count({ where }),
  ])
  const hasMore = linhas.length > filtros.limite
  const pagina = linhas.slice(0, filtros.limite)
  const realizadas = verCusto
    ? await margensRealizadasDosProdutos(tenantId, pagina.map((p) => p.id))
    : new Map()
  const itens = pagina.map((p) => {
    const taxa = config ? Math.max(config.taxaPixPercent, config.taxaCartaoPercent) : 0
    const alvo = p.margemAlvoPercent?.toNumber() ?? config?.margemPadraoPercent ?? 0
    const margemPlanejada = verCusto
      ? margemReal(p.precoVendaCentavos, n(p.custoTotalCentavos), taxa, config?.impostoPercent ?? 0)
      : null
    const realizada = realizadas.get(p.id)
    return {
      id: p.id,
      nome: p.nome,
      tipo: p.tipo,
      categoria: p.categoria,
      clienteId: p.clienteId,
      cliente: p.cliente,
      precoVendaCentavos: p.precoVendaCentavos,
      custoTotalCentavos: verCusto ? n(p.custoTotalCentavos) : null,
      precoSugeridoCentavos: verCusto ? p.precoSugeridoCentavos : null,
      margemAlvoPercent: verCusto ? alvo : null,
      margemRealPercent: margemPlanejada,
      margemPlanejadaPercent: margemPlanejada,
      margemRealizadaPercent: verCusto ? realizada?.margemRealizadaPercent ?? null : null,
      usouCustoCadastrado: verCusto ? realizada?.usouCustoCadastrado ?? false : null,
      causasDesvio: verCusto ? realizada?.causas ?? null : null,
      ativo: p.ativo,
    }
  })
  return { itens, total, proximoCursor: hasMore ? itens.at(-1)?.id ?? null : null }
}
