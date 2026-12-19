import type { Prisma } from "@/lib/generated/prisma/client"
import { paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import {
  JANELA_RENDIMENTO_PADRAO,
  LIMIAR_ALERTA_RENDIMENTO_PADRAO,
  rendimentosEsperadosDoDia,
  resumirRendimentoReal,
  type ReceitaParaRendimentoEsperado,
} from "@/lib/domain/rendimento-real"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { DadosRegistrarRendimentos } from "@/lib/schemas/rendimento-real"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { recalcularProdutoNutricional, recalcularReceitaNutricional } from "@/lib/services/nutricao"
import { recalcularCustosAposRendimento } from "@/lib/services/rendimento-custo"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const n = (valor: Prisma.Decimal | number | null | undefined): number =>
  valor === null || valor === undefined ? 0 : typeof valor === "number" ? valor : valor.toNumber()

async function parametrosDoTenant(tenantId: string) {
  const config = await prismaDoTenant(tenantId).configFinanceira.findUnique({
    where: { tenantId },
    select: { janelaRendimentoLotes: true, limiteAlertaRendimentoPercent: true },
  })
  return {
    janela: config?.janelaRendimentoLotes ?? JANELA_RENDIMENTO_PADRAO,
    limiarPercent: n(config?.limiteAlertaRendimentoPercent) || LIMIAR_ALERTA_RENDIMENTO_PADRAO,
  }
}

async function catalogoDoDia(tenantId: string, produtoIds: string[]) {
  const db = prismaDoTenant(tenantId)
  const produtosDb = await db.produto.findMany({
    where: { id: { in: produtoIds } },
    select: { id: true, itens: { select: { receitaId: true, quantidade: true, unidade: true } } },
  })
  if (produtosDb.length !== new Set(produtoIds).size) {
    throw new ErroDeNegocio(422, "PRODUTO_INVALIDO", "Um ou mais produtos não existem neste negócio.")
  }
  const selecao = {
    id: true,
    nome: true,
    rendimentoQtde: true,
    rendimentoUnidade: true,
    perdaPercent: true,
    itens: { select: { subReceitaId: true, quantidade: true, unidade: true } },
  } as const
  const nivel1 = await db.receita.findMany({
    where: { id: { in: [...new Set(produtosDb.flatMap((p) => p.itens.flatMap((i) => i.receitaId ? [i.receitaId] : [])))] } },
    select: selecao,
  })
  const conhecidas = new Set(nivel1.map((r) => r.id))
  const nivel2 = await db.receita.findMany({
    where: { id: { in: [...new Set(nivel1.flatMap((r) => r.itens.flatMap((i) => i.subReceitaId ? [i.subReceitaId] : [])))].filter((id) => !conhecidas.has(id)) } },
    select: selecao,
  })
  const receitas = new Map<string, ReceitaParaRendimentoEsperado>(
    [...nivel1, ...nivel2].map((r) => [r.id, {
      id: r.id,
      nome: r.nome,
      rendimentoQtde: n(r.rendimentoQtde),
      rendimentoUnidade: r.rendimentoUnidade,
      perdaPercent: n(r.perdaPercent),
      itens: r.itens.map((i) => ({ subReceitaId: i.subReceitaId, quantidade: n(i.quantidade), unidade: i.unidade })),
    }]),
  )
  const produtos = new Map(produtosDb.map((p) => [p.id, {
    id: p.id,
    itens: p.itens.map((i) => ({ receitaId: i.receitaId, quantidade: n(i.quantidade), unidade: i.unidade })),
  }]))
  return { produtos, receitas }
}

export async function listarRendimentosEsperados(
  tenantId: string,
  producao: readonly { produtoId: string; quantidade: number }[],
) {
  const ids = [...new Set(producao.map((item) => item.produtoId))]
  if (ids.length === 0) return []
  const { produtos, receitas } = await catalogoDoDia(tenantId, ids)
  return rendimentosEsperadosDoDia(produtos, receitas, producao)
}

export async function registrarRendimentos(
  tenantId: string,
  userId: string,
  dados: DadosRegistrarRendimentos,
) {
  const db = prismaDoTenant(tenantId)
  if (dados.ordemProducaoId) {
    const ordem = await db.ordemProducao.findFirst({ where: { id: dados.ordemProducaoId }, select: { id: true } })
    if (!ordem) throw naoEncontrado("Ordem de produção")
  }
  const esperados = await listarRendimentosEsperados(tenantId, dados.producao)
  const porReceita = new Map(esperados.map((item) => [item.receitaId, item]))
  const data = paraDataDoBanco(dados.data as ISODateString)
  const gravados = []
  for (const item of dados.itens) {
    const esperado = porReceita.get(item.receitaId)
    if (!esperado) throw new ErroDeNegocio(422, "RECEITA_FORA_DO_DIA", "Esta receita não entra na produção informada.")
    const registro = await db.rendimentoRegistrado.create({
      data: {
        tenantId,
        receitaId: item.receitaId,
        ordemProducaoId: dados.ordemProducaoId ?? null,
        data,
        qtdeEsperada: esperado.qtdeEsperada.toFixed(3),
        qtdeReal: item.qtdeReal.toFixed(3),
        userId,
      },
      select: { id: true, receitaId: true, qtdeEsperada: true, qtdeReal: true },
    })
    gravados.push({
      id: registro.id,
      receitaId: registro.receitaId,
      qtdeEsperada: n(registro.qtdeEsperada),
      qtdeReal: n(registro.qtdeReal),
    })
  }
  await registrarAuditoria({ tenantId, userId, entidade: "RendimentoRegistrado", entidadeId: gravados[0]?.id ?? dados.data, acao: "CRIAR" })
  return { itens: gravados }
}

export async function obterResumoRendimentoDaReceita(tenantId: string, receitaId: string) {
  const db = prismaDoTenant(tenantId)
  const receita = await db.receita.findFirst({
    where: { id: receitaId },
    select: { id: true, rendimentoQtde: true, rendimentoUnidade: true },
  })
  if (!receita) throw naoEncontrado("Receita")
  const { janela, limiarPercent } = await parametrosDoTenant(tenantId)
  const registros = await db.rendimentoRegistrado.findMany({
    where: { receitaId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: janela,
    select: { qtdeEsperada: true, qtdeReal: true },
  })
  const resumo = resumirRendimentoReal(
    registros.map((r) => ({ qtdeEsperada: n(r.qtdeEsperada), qtdeReal: n(r.qtdeReal) })),
    n(receita.rendimentoQtde),
    { janela, limiarPercent },
  )
  return {
    ...resumo,
    rendimentoUnidade: receita.rendimentoUnidade,
    limiarPercent,
  }
}

async function snapshotDaReceita(tx: Prisma.TransactionClient, receitaId: string) {
  const receita = await tx.receita.findFirstOrThrow({
    where: { id: receitaId },
    include: { itens: { orderBy: { ordem: "asc" } } },
  })
  return {
    nome: receita.nome,
    descricao: receita.descricao,
    modoPreparo: receita.modoPreparo,
    rendimentoQtde: receita.rendimentoQtde.toString(),
    rendimentoUnidade: receita.rendimentoUnidade,
    perdaPercent: receita.perdaPercent.toString(),
    tempoPreparoMin: receita.tempoPreparoMin,
    validadeDias: receita.validadeDias,
    itens: receita.itens.map((item) => ({
      insumoId: item.insumoId,
      subReceitaId: item.subReceitaId,
      quantidade: item.quantidade.toString(),
      unidade: item.unidade,
      quantidadeEhBruta: item.quantidadeEhBruta,
      ordem: item.ordem,
    })),
  }
}

export async function aplicarRendimentoMedioNaFicha(tenantId: string, userId: string, receitaId: string) {
  const db = prismaDoTenant(tenantId)
  const resumo = await obterResumoRendimentoDaReceita(tenantId, receitaId)
  if (resumo.mediaObservada === null) {
    throw new ErroDeNegocio(422, "SEM_RENDIMENTO", "Ainda não há lotes registrados para atualizar a ficha.")
  }
  const media = Math.round(resumo.mediaObservada * 1000) / 1000
  if (media <= 0) throw new ErroDeNegocio(422, "RENDIMENTO_INVALIDO", "A média de rendimento precisa ser maior que zero.")

  const produtoIds = await db.$transaction(async (tx) => {
    const atual = await tx.receita.findFirst({ where: { id: receitaId }, select: { id: true, rendimentoQtde: true } })
    if (!atual) throw naoEncontrado("Receita")
    const ultima = await tx.receitaVersao.findFirst({ where: { receitaId }, orderBy: { numero: "desc" }, select: { numero: true } })
    await tx.receitaVersao.create({
      data: {
        tenantId,
        receitaId,
        numero: (ultima?.numero ?? 0) + 1,
        snapshot: await snapshotDaReceita(tx as unknown as Prisma.TransactionClient, receitaId),
        motivo: "Ajuste pelo rendimento real da cozinha",
        userId,
      },
    })
    await tx.receita.update({
      where: { id: receitaId },
      data: { rendimentoQtde: media.toFixed(3) },
    })
    await tx.calculoNutricional.updateMany({
      where: { receitaId, estado: { in: ["COMPLETO", "INCOMPLETO"] } },
      data: { estado: "DESATUALIZADO" },
    })
    return recalcularCustosAposRendimento(tx as unknown as Prisma.TransactionClient, tenantId, receitaId)
  })

  if (produtoIds.length) {
    await db.calculoNutricional.updateMany({
      where: { produtoId: { in: produtoIds }, estado: { in: ["COMPLETO", "INCOMPLETO"] } },
      data: { estado: "DESATUALIZADO" },
    })
  }

  const nutricaoAtiva = await db.tenantModulo.findFirst({ where: { modulo: "NUTRICAO", ativo: true }, select: { id: true } })
  if (nutricaoAtiva) {
    try { await recalcularReceitaNutricional(tenantId, receitaId) } catch { /* rendimento em UN ou sem itens */ }
    for (const produtoId of produtoIds) {
      try { await recalcularProdutoNutricional(tenantId, produtoId) } catch { /* permanece desatualizado */ }
    }
  }

  await registrarAuditoria({ tenantId, userId, entidade: "Receita", entidadeId: receitaId, acao: "ATUALIZAR" })
  return obterResumoRendimentoDaReceita(tenantId, receitaId)
}
