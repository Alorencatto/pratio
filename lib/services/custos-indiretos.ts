import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { encerrarVigenciaNoDiaAnterior, primeiroDiaDoMes, ultimoDiaDoMes } from "@/lib/domain/fechamento"
import type { Prisma } from "@/lib/generated/prisma/client"
import { conflito, naoEncontrado, semPermissao } from "@/lib/http/erros"
import type {
  DadosAtualizarCustoIndireto,
  DadosCustoIndireto,
  FiltrosCustosIndiretos,
} from "@/lib/schemas/custo-indireto"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { recalcularCascata } from "@/lib/services/cascata"
import { podeVerCusto } from "@/lib/domain/permissoes"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export function exigirAcessoACustosIndiretos(papel: PapelMembro) {
  if (!podeVerCusto(papel)) throw semPermissao()
}

/** Soma os valores mensais vigentes no mês de `referencia` para custos ativos (rateio de precificação). */
export async function somarCustosIndiretosVigentes(
  tx: Prisma.TransactionClient | ReturnType<typeof prismaDoTenant>,
  referencia: ISODateString,
): Promise<number> {
  const inicioMes = paraDataDoBanco(primeiroDiaDoMes(referencia))
  const fimMes = paraDataDoBanco(ultimoDiaDoMes(referencia))
  // Os dois clients executam a mesma operação; a união dos delegates genéricos
  // do Prisma não possui uma assinatura chamável pelo TypeScript.
  const valores = await (tx as Prisma.TransactionClient).custoIndiretoValor.findMany({
    where: {
      vigenteDesde: { lte: fimMes },
      OR: [{ vigenteAte: null }, { vigenteAte: { gte: inicioMes } }],
      custoIndireto: { ativo: true },
    },
    select: { valorMensalCentavos: true },
  })
  return valores.reduce((soma, item) => soma + item.valorMensalCentavos, 0)
}

function projetar(custo: {
  id: string
  nome: string
  categoria: string
  ativo: boolean
  createdAt: Date
  updatedAt: Date
  valores: { valorMensalCentavos: number; vigenteDesde: Date; vigenteAte: Date | null }[]
}) {
  const vigente = custo.valores[0]
  return {
    id: custo.id,
    nome: custo.nome,
    categoria: custo.categoria,
    ativo: custo.ativo,
    valorMensalCentavos: vigente?.valorMensalCentavos ?? 0,
    vigenteDesde: vigente ? daDataDoBanco(vigente.vigenteDesde) : null,
    vigenteAte: vigente?.vigenteAte ? daDataDoBanco(vigente.vigenteAte) : null,
    createdAt: custo.createdAt.toISOString(),
    updatedAt: custo.updatedAt.toISOString(),
  }
}

async function valorVigenteInclude(referencia: ISODateString) {
  const fimMes = paraDataDoBanco(ultimoDiaDoMes(referencia))
  const inicioMes = paraDataDoBanco(primeiroDiaDoMes(referencia))
  return {
    valores: {
      where: {
        vigenteDesde: { lte: fimMes },
        OR: [{ vigenteAte: null }, { vigenteAte: { gte: inicioMes } }],
      },
      orderBy: { vigenteDesde: "desc" as const },
      take: 1,
    },
  }
}

export async function listarCustosIndiretos(tenantId: string, filtros: FiltrosCustosIndiretos, referencia: ISODateString) {
  const db = prismaDoTenant(tenantId)
  const where: Prisma.CustoIndiretoWhereInput = {
    ...(filtros.q ? { nome: { contains: filtros.q, mode: "insensitive" } } : {}),
    ...(filtros.categoria ? { categoria: filtros.categoria } : {}),
    ...(filtros.ativo === "todos" ? {} : { ativo: filtros.ativo === "true" }),
  }
  if (filtros.cursor && !(await db.custoIndireto.findFirst({ where: { ...where, id: filtros.cursor }, select: { id: true } }))) {
    throw naoEncontrado("Custo indireto")
  }
  const linhas = await db.custoIndireto.findMany({
    where,
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    include: await valorVigenteInclude(referencia),
  })
  const pagina = linhas.slice(0, filtros.limite)
  const totalMes = pagina.filter((c) => c.ativo).reduce((s, c) => s + (c.valores[0]?.valorMensalCentavos ?? 0), 0)
  return {
    itens: pagina.map(projetar),
    proximoCursor: linhas.length > filtros.limite ? pagina.at(-1)!.id : null,
    totalMensalVigenteCentavos: totalMes,
  }
}

export async function obterCustoIndireto(tenantId: string, id: string, referencia: ISODateString) {
  const custo = await prismaDoTenant(tenantId).custoIndireto.findFirst({
    where: { id },
    include: await valorVigenteInclude(referencia),
  })
  if (!custo) throw naoEncontrado("Custo indireto")
  return projetar(custo)
}

export async function listarHistoricoDoCusto(tenantId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  if (!(await db.custoIndireto.findFirst({ where: { id }, select: { id: true } }))) throw naoEncontrado("Custo indireto")
  const valores = await db.custoIndiretoValor.findMany({
    where: { custoIndiretoId: id },
    orderBy: [{ vigenteDesde: "desc" }, { id: "desc" }],
  })
  return valores.map((v) => ({
    id: v.id,
    valorMensalCentavos: v.valorMensalCentavos,
    vigenteDesde: daDataDoBanco(v.vigenteDesde),
    vigenteAte: v.vigenteAte ? daDataDoBanco(v.vigenteAte) : null,
    createdAt: v.createdAt.toISOString(),
  }))
}

async function gravarValor(
  tx: Prisma.TransactionClient,
  tenantId: string,
  custoIndiretoId: string,
  valorMensalCentavos: number,
  vigenteDesde: ISODateString,
) {
  const desde = paraDataDoBanco(vigenteDesde)
  const aberto = await tx.custoIndiretoValor.findFirst({
    where: { custoIndiretoId, vigenteAte: null },
    orderBy: { vigenteDesde: "desc" },
  })
  const mesmoMes = await tx.custoIndiretoValor.findUnique({
    where: { tenantId_custoIndiretoId_vigenteDesde: { tenantId, custoIndiretoId, vigenteDesde: desde } },
  })
  if (mesmoMes) {
    return tx.custoIndiretoValor.update({
      where: { id: mesmoMes.id },
      data: { valorMensalCentavos },
    })
  }
  if (aberto && aberto.vigenteDesde < desde) {
    await tx.custoIndiretoValor.update({
      where: { id: aberto.id },
      data: { vigenteAte: paraDataDoBanco(encerrarVigenciaNoDiaAnterior(vigenteDesde)) },
    })
  } else if (aberto && aberto.vigenteDesde.getTime() === desde.getTime()) {
    return tx.custoIndiretoValor.update({
      where: { id: aberto.id },
      data: { valorMensalCentavos },
    })
  }
  return tx.custoIndiretoValor.create({
    data: { tenantId, custoIndiretoId, valorMensalCentavos, vigenteDesde: desde },
  })
}

export async function criarCustoIndireto(tenantId: string, userId: string, dados: DadosCustoIndireto) {
  const db = prismaDoTenant(tenantId)
  const id = await db.$transaction(async (tx) => {
    const custo = await tx.custoIndireto.create({
      data: { tenantId, nome: dados.nome, categoria: dados.categoria, ativo: dados.ativo },
    })
    const contexto = tx as unknown as Prisma.TransactionClient
    await gravarValor(contexto, tenantId, custo.id, dados.valorMensalCentavos, dados.vigenteDesde)
    await recalcularCascata(contexto, tenantId, [], true)
    return custo.id
  }, { timeout: 30_000, isolationLevel: "Serializable" })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "CustoIndireto",
    entidadeId: id,
    acao: "CRIAR",
    depois: dados,
  })
  return obterCustoIndireto(tenantId, id, dados.vigenteDesde)
}

export async function atualizarCustoIndireto(tenantId: string, userId: string, id: string, dados: DadosAtualizarCustoIndireto) {
  const db = prismaDoTenant(tenantId)
  const antes = await db.$transaction(async (tx) => {
    const existente = await tx.custoIndireto.findFirst({ where: { id } })
    if (!existente) throw naoEncontrado("Custo indireto")
    await tx.custoIndireto.update({
      where: { id },
      data: { nome: dados.nome, categoria: dados.categoria, ativo: dados.ativo },
    })
    const contexto = tx as unknown as Prisma.TransactionClient
    if (dados.valorMensalCentavos !== undefined && dados.vigenteDesde) {
      await gravarValor(contexto, tenantId, id, dados.valorMensalCentavos, dados.vigenteDesde)
    }
    await recalcularCascata(contexto, tenantId, [], true)
    return { nome: existente.nome, categoria: existente.categoria, ativo: existente.ativo }
  }, { timeout: 30_000, isolationLevel: "Serializable" })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "CustoIndireto",
    entidadeId: id,
    acao: "ATUALIZAR",
    antes,
    depois: dados,
  })
  return obterCustoIndireto(
    tenantId,
    id,
    dados.vigenteDesde ?? primeiroDiaDoMes(daDataDoBanco(new Date())),
  )
}

export async function desativarCustoIndireto(tenantId: string, userId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  await db.$transaction(async (tx) => {
    const existente = await tx.custoIndireto.findFirst({ where: { id } })
    if (!existente) throw naoEncontrado("Custo indireto")
    if (!existente.ativo) throw conflito("JA_DESATIVADO", "Este custo já está desativado.")
    await tx.custoIndireto.update({ where: { id }, data: { ativo: false } })
    await recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, [], true)
  }, { timeout: 30_000, isolationLevel: "Serializable" })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "CustoIndireto",
    entidadeId: id,
    acao: "DESATIVAR",
    antes: { ativo: true },
    depois: { ativo: false },
  })
  return { ok: true as const }
}
