import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { cardapioCobreSemana, intervaloDaSemana, ordenarPendencias } from "@/lib/domain/pendencias-nutricionais"
import { explicarNutricao } from "@/lib/services/explicacao-nutricional"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export interface PendenciaNutricional {
  produtoId: string
  nome: string
  estado: "DESATUALIZADO" | "INCOMPLETO"
  naSemana: boolean
  insumoId: string | null
  insumoNome: string | null
}

export async function listarPendenciasNutricionais(tenantId: string, hoje: ISODateString): Promise<PendenciaNutricional[]> {
  const db = prismaDoTenant(tenantId)
  const semana = intervaloDaSemana(hoje)
  const [calculos, cardapios] = await Promise.all([
    db.calculoNutricional.findMany({
      where: { produtoId: { not: null }, estado: { in: ["INCOMPLETO", "DESATUALIZADO"] } },
      select: { estado: true, produto: { select: { id: true, nome: true } } },
    }),
    db.cardapio.findMany({
      where: { dataInicio: { lte: paraDataDoBanco(semana.fim) }, dataFim: { gte: paraDataDoBanco(semana.inicio) } },
      select: { dataInicio: true, dataFim: true, itens: { select: { produtoId: true } } },
    }),
  ])
  const naSemana = new Set(cardapios.filter((menu) => cardapioCobreSemana(daDataDoBanco(menu.dataInicio), daDataDoBanco(menu.dataFim), semana.inicio, semana.fim)).flatMap((menu) => menu.itens.map((item) => item.produtoId)))
  const pendencias = await Promise.all(calculos.flatMap((calculo) => {
    const produto = calculo.produto
    if (!produto || (calculo.estado !== "INCOMPLETO" && calculo.estado !== "DESATUALIZADO")) return []
    const estado = calculo.estado
    return [explicarNutricao(tenantId, "produto", produto.id).then((explicacao) => ({
      produtoId: produto.id,
      nome: produto.nome,
      estado,
      naSemana: naSemana.has(produto.id),
      insumoId: explicacao.faltantesPorInsumo[0]?.insumoId ?? null,
      insumoNome: explicacao.faltantesPorInsumo[0]?.nome ?? null,
    }))]
  }))
  return ordenarPendencias(pendencias)
}

export async function listarPendenciasDeHoje(tenantId: string): Promise<PendenciaNutricional[] | null> {
  const negocio = await prismaDoTenant(tenantId).tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })
  const modulo = await prismaDoTenant(tenantId).tenantModulo.findFirst({ where: { modulo: "NUTRICAO", ativo: true }, select: { id: true } })
  if (!modulo) return null
  return listarPendenciasNutricionais(tenantId, hojeNoFuso(negocio.timezone))
}
