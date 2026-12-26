import {
  AVISO_COMPRA_E_PRODUCAO,
  MOTIVO_COMPRA_SEM_ESTOQUE,
  compararComprasComFichas,
  custoVigenteEm,
  type CompraRecebidaDeInsumo,
  type InsumoDaComparacao,
  type LinhaComprasVsFichas,
  type PedidoDeFicha,
} from "@/lib/domain/compras-vs-fichas"
import { paraDataDoBanco } from "@/lib/domain/datas"
import { explodirInsumos } from "@/lib/domain/explosao-insumos"
import type { PeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { carregarCatalogoParaCmv, soUnicos } from "@/lib/services/cmv-catalogo"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export interface ResultadoComprasVsFichas {
  periodo: PeriodoFinanceiro
  estoqueAtivo: boolean
  fichasPediamCentavos: number
  comprasReceberamCentavos: number | null
  diferencaCentavos: number | null
  motivoCompraIndisponivel: string | null
  aviso: string
  itens: LinhaComprasVsFichas[]
}

/** #231: o que as fichas pediram ao lado do que foi comprado no período. Não altera o CMV. */
export async function obterComprasVsFichas(
  tenantId: string,
  periodo: PeriodoFinanceiro,
): Promise<ResultadoComprasVsFichas> {
  const db = prismaDoTenant(tenantId)
  const tenant = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: {
      modulos: { where: { modulo: "ESTOQUE", ativo: true }, select: { id: true } },
    },
  })
  const estoqueAtivo = tenant.modulos.length > 0

  const pedidosDb = await db.pedido.findMany({
    where: {
      dataEntrega: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) },
      status: { notIn: ["PENDENTE", "CANCELADO"] },
    },
    select: {
      createdAt: true,
      itens: { select: { produtoId: true, quantidade: true } },
    },
  })

  const produtoIds = soUnicos(pedidosDb.flatMap((p) => p.itens.map((i) => i.produtoId)))
  const catalogo = await carregarCatalogoParaCmv(db, produtoIds)

  const pedidosExplodidos: { momento: Date; insumoId: string; quantidade: string }[] = []
  for (const pedido of pedidosDb) {
    const qtdePorProduto = new Map<string, number>()
    for (const item of pedido.itens) {
      qtdePorProduto.set(item.produtoId, (qtdePorProduto.get(item.produtoId) ?? 0) + item.quantidade)
    }
    const producao = [...qtdePorProduto.entries()]
      .filter(([, q]) => q > 0)
      .map(([produtoId, quantidade]) => ({ produtoId, quantidade }))
    if (producao.length === 0) continue
    try {
      for (const linha of explodirInsumos(producao, catalogo)) {
        pedidosExplodidos.push({
          momento: pedido.createdAt,
          insumoId: linha.insumoId,
          quantidade: linha.quantidade.toString(),
        })
      }
    } catch {
      // Ficha incompleta: a mesma base do teórico omite a explosão.
    }
  }

  const comprasRecebidas: CompraRecebidaDeInsumo[] = []
  if (estoqueAtivo) {
    const compras = await db.compra.findMany({
      where: {
        status: { in: ["RECEBIDA", "DIVERGENTE"] },
        data: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) },
      },
      select: {
        itens: {
          select: {
            insumoId: true,
            quantidadeRecebida: true,
            precoRecebidoCentavos: true,
          },
        },
      },
    })
    for (const compra of compras) {
      for (const item of compra.itens) {
        if (item.quantidadeRecebida === null || item.precoRecebidoCentavos === null) continue
        comprasRecebidas.push({
          insumoId: item.insumoId,
          quantidadeRecebida: item.quantidadeRecebida,
          precoRecebidoCentavos: item.precoRecebidoCentavos,
        })
      }
    }
  }

  const idsInsumos = soUnicos([
    ...pedidosExplodidos.map((p) => p.insumoId),
    ...comprasRecebidas.map((c) => c.insumoId),
  ])
  const insumosDb =
    idsInsumos.length === 0
      ? []
      : await db.insumo.findMany({
          where: { id: { in: idsInsumos } },
          select: {
            id: true,
            nome: true,
            unidadeBase: true,
            custoPorUnidadeBaseCentavos: true,
            precosHistorico: {
              orderBy: { registradoEm: "asc" },
              select: { registradoEm: true, custoPorUnidadeBaseCentavos: true },
            },
          },
        })
  const porId = new Map(insumosDb.map((i) => [i.id, i]))

  const pedidos: PedidoDeFicha[] = pedidosExplodidos.map((linha) => {
    const insumo = porId.get(linha.insumoId)
    const custo = custoVigenteEm(
      insumo?.precosHistorico ?? [],
      linha.momento,
      insumo?.custoPorUnidadeBaseCentavos ?? 0,
    )
    return {
      insumoId: linha.insumoId,
      quantidade: linha.quantidade,
      custoPorUnidadeBaseCentavos: custo,
    }
  })

  const insumos: InsumoDaComparacao[] = insumosDb.map((i) => ({
    insumoId: i.id,
    nome: i.nome,
    unidadeBase: i.unidadeBase,
  }))

  const dominio = compararComprasComFichas({
    insumos,
    pedidos,
    compras: estoqueAtivo ? comprasRecebidas : null,
  })

  return {
    periodo,
    estoqueAtivo,
    fichasPediamCentavos: dominio.fichasPediamCentavos,
    comprasReceberamCentavos: dominio.comprasReceberamCentavos,
    diferencaCentavos: dominio.diferencaCentavos,
    motivoCompraIndisponivel: estoqueAtivo ? null : MOTIVO_COMPRA_SEM_ESTOQUE,
    aviso: AVISO_COMPRA_E_PRODUCAO,
    itens: dominio.itens,
  }
}
