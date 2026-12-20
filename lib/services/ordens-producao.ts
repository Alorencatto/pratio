import { movimentarLotes } from "./lotes-estoque"
import { type z } from "zod"
import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { paraDecimal } from "@/lib/domain/decimal"
import { explodirInsumos } from "@/lib/domain/explosao-insumos"
import {
  montarResumoDasOrdensDoPeriodo,
  validarPeriodoParaOrdensEmLote,
  type ResultadoDoDiaNoLote,
} from "@/lib/domain/ordens-producao-lote"
import { listarDatasDoPeriodo } from "@/lib/domain/producao-quadro"
import { ErroDeNegocio, conflito, naoEncontrado } from "@/lib/http/erros"
import type { PeriodoDaRequisicao, esquemaAtualizarOrdem } from "@/lib/schemas/producao"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import { creditarProdutoDaOrdem } from "./estoque-produtos"
import { calcularPlanoDoPeriodo } from "./producao"
import { aplicarEntradasRapidas, consumoDaOrdem, prepararBaixas, registrarDivergenciaDaProducao } from "./ordens-producao-estoque"

const selecao = {
  id: true, data: true, status: true,
  itens: {
    orderBy: { id: "asc" },
    select: {
      id: true, produtoId: true, qtdePlanejada: true, qtdeProduzida: true, consumoUnitario: true,
      produto: { select: { nome: true, exigeValidade: true, validadeDias: true, estoque: { select: { id: true } } } },
    },
  },
} as const

type Ordem = NonNullable<Awaited<ReturnType<typeof buscarOrdem>>>

function buscarOrdem(tenantId: string, data: ISODateString) {
  return prismaDoTenant(tenantId).ordemProducao.findFirst({ where: { data: paraDataDoBanco(data) }, select: selecao })
}

function projetarOrdem(ordem: Ordem) {
  return {
    id: ordem.id, data: daDataDoBanco(ordem.data), status: ordem.status,
    itens: ordem.itens.map(({ id, produtoId, produto, qtdePlanejada, qtdeProduzida }) => ({
      id, produtoId, nome: produto.nome, qtdePlanejada, qtdeProduzida, estocavel: Boolean(produto.estoque),
      exigeValidade: produto.exigeValidade, validadeDias: produto.validadeDias,
    })),
  }
}

export type OrdemDeProducaoData = ReturnType<typeof projetarOrdem> & { lotes?: LoteDaOrdem[] }

/** Lote de produto criado ao concluir a ordem, usado nas etiquetas do dia (#195). */
export interface LoteDaOrdem {
  id: string
  produtoId: string
  nome: string
  codigo: string
  validade: ISODateString | null
  quantidade: number
}

export type OrdemAtualizadaData = OrdemDeProducaoData

/** Produtos com controle de estoque no tenant, para o atalho de perda no modo foco antes de existir ordem (#200). */
export async function listarProdutosEstocaveis(tenantId: string, produtoIds: string[]) {
  if (produtoIds.length === 0) return new Set<string>()
  const produtos = await prismaDoTenant(tenantId).produto.findMany({
    where: { id: { in: produtoIds }, estoque: { isNot: null } },
    select: { id: true },
  })
  return new Set(produtos.map((p) => p.id))
}

type LeitorDeLotes = Pick<TransacaoDoTenant, "loteEstoque">

async function lotesDaOrdem(db: LeitorDeLotes, ordemProducaoId: string): Promise<LoteDaOrdem[]> {
  const lotes = await db.loteEstoque.findMany({
    where: { ordemProducaoId, tipoItem: "PRODUTO" },
    orderBy: [{ criadoEm: "asc" }, { id: "asc" }],
    select: { id: true, produtoId: true, codigo: true, validade: true, quantidade: true, produto: { select: { nome: true } } },
  })
  return lotes.map((lote) => ({
    id: lote.id,
    produtoId: lote.produtoId!,
    nome: lote.produto?.nome ?? "Produto",
    codigo: lote.codigo,
    validade: lote.validade ? daDataDoBanco(lote.validade) : null,
    quantidade: lote.quantidade.toNumber(),
  }))
}

function comLotes(ordem: OrdemDeProducaoData, lotes: LoteDaOrdem[]): OrdemDeProducaoData {
  return lotes.length > 0 ? { ...ordem, lotes } : ordem
}

export async function obterOrdemDoDia(
  tenantId: string,
  data: ISODateString,
): Promise<OrdemDeProducaoData | null> {
  const db = prismaDoTenant(tenantId)
  const ordem = await buscarOrdem(tenantId, data)
  if (!ordem) return null
  const base = projetarOrdem(ordem)
  if (ordem.status !== "CONCLUIDA") return base
  return comLotes(base, await lotesDaOrdem(db, ordem.id))
}

function erroPrisma(erro: unknown, codigo: string) {
  return typeof erro === "object" && erro !== null && "code" in erro && erro.code === codigo
}

export async function gerarOrdemDoDia(tenantId: string, data: ISODateString, incluirPendentes: boolean) {
  const existente = await obterOrdemDoDia(tenantId, data)
  if (existente) return existente
  const calculado = await calcularPlanoDoPeriodo(tenantId, { de: data, ate: data, incluirPendentes })
  const itens = calculado.plano.totaisPorProduto.map(({ produtoId, quantidade }) => ({
    tenantId, produtoId, qtdePlanejada: quantidade,
    consumoUnitario: explodirInsumos([{ produtoId, quantidade: 1 }], calculado.catalogo, false)
      .map((insumo) => ({ insumoId: insumo.insumoId, quantidade: insumo.quantidade.toString(), unidade: insumo.unidadeBase })),
  }))
  if (itens.length === 0) throw conflito("SEM_PRODUCAO", "Não há produtos planejados para esse dia.")
  try {
    return projetarOrdem(await prismaDoTenant(tenantId).ordemProducao.create({
      data: { tenantId, data: paraDataDoBanco(data), itens: { create: itens } },
      select: selecao,
    }))
  } catch (erro) {
    if (!erroPrisma(erro, "P2002")) throw erro
    const criada = await obterOrdemDoDia(tenantId, data)
    if (!criada) throw erro
    return criada
  }
}

/**
 * RF-510: gera uma ordem diária por dia do período (≤ 7 dias).
 * Idempotente nas que já existem; dias sem plano contam à parte; falhas em um dia não interrompem os demais.
 */
export async function gerarOrdensDoPeriodo(tenantId: string, periodo: PeriodoDaRequisicao) {
  validarPeriodoParaOrdensEmLote(periodo)
  const resultados: ResultadoDoDiaNoLote[] = []

  for (const data of listarDatasDoPeriodo(periodo.de, periodo.ate)) {
    const existente = await obterOrdemDoDia(tenantId, data)
    if (existente) {
      resultados.push({ data, status: "ja_existia" })
      continue
    }
    try {
      await gerarOrdemDoDia(tenantId, data, periodo.incluirPendentes)
      resultados.push({ data, status: "criada" })
    } catch (erro) {
      if (erro instanceof ErroDeNegocio && erro.code === "SEM_PRODUCAO") {
        resultados.push({ data, status: "sem_producao" })
        continue
      }
      const mensagem = erro instanceof Error ? erro.message : "Não foi possível gerar a ordem deste dia."
      resultados.push({ data, status: "falha", mensagem })
    }
  }

  return montarResumoDasOrdensDoPeriodo(resultados)
}

/** RF-505/803. Quantidades, baixa e conclusão são confirmadas na mesma transação. */
export async function atualizarOrdem(
  tenantId: string,
  userId: string,
  id: string,
  dados: z.infer<typeof esquemaAtualizarOrdem>,
): Promise<OrdemAtualizadaData> {
  const db = prismaDoTenant(tenantId)
  const itensEnviados = new Map(dados.itens.map((item) => [item.id, item]))
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      return await db.$transaction(async (tx) => {
        const ordem = await tx.ordemProducao.findFirst({ where: { id }, select: selecao })
        if (!ordem) throw naoEncontrado("Ordem de produção")
        if (ordem.itens.length !== itensEnviados.size || ordem.itens.some((item) => !itensEnviados.has(item.id))) {
          throw conflito("ITENS_DA_ORDEM_INVALIDOS", "Informe a quantidade produzida de todos os itens da ordem.")
        }
        if (ordem.status === "CONCLUIDA") {
          if (dados.concluir && ordem.itens.every((item) => itensEnviados.get(item.id)?.quantidade === item.qtdeProduzida)) {
            return comLotes(projetarOrdem(ordem), await lotesDaOrdem(tx, id))
          }
          throw conflito("ORDEM_CONCLUIDA", "Esta ordem já foi concluída.")
        }

        if (dados.concluir) {
          const consumos = consumoDaOrdem(ordem, itensEnviados)
          await aplicarEntradasRapidas(tx, tenantId, userId, dados.entradasRapidas, consumos)
          const preparadas = await prepararBaixas(tx, consumos, dados.registrarDivergencia)
          for (const preparada of preparadas) {
            const { insumoId, saldoAnterior, saldoExistente, faltante, nome, unidade } = preparada
            const saldoAtual = saldoExistente.gt(0)
              ? paraDecimal(saldoAnterior, "Saldo de estoque").minus(saldoExistente)
              : paraDecimal(0, "Saldo de estoque")
            if (saldoExistente.gt(0)) {
              await tx.estoqueInsumo.update({ where: { insumoId }, data: { qtdeAtual: saldoAtual.toFixed(3) } })
              await movimentarLotes(tx, {
                tenantId, userId, insumoId, tipoItem: "INSUMO", tipo: "PRODUCAO", ordemProducaoId: id,
              }, saldoAnterior, saldoAtual.toFixed(3), { somenteVigentes: true, quantidadeNegativa: true })
            }
            if (faltante.gt(0)) {
              await registrarDivergenciaDaProducao(tx, {
                tenantId, userId, ordemProducaoId: id, insumoId, nome, unidade, quantidade: faltante,
              })
            }
          }
        }

        for (const item of ordem.itens) {
          const itemId = item.id
          const { quantidade: qtdeProduzida, validade, codigoLote } = itensEnviados.get(itemId)!
          if (dados.concluir) {
            await creditarProdutoDaOrdem(tx, tenantId, userId, id, item.produtoId, qtdeProduzida, ordem.data, { validade, codigoLote })
          }
          await tx.ordemProducaoItem.update({ where: { id: itemId }, data: { qtdeProduzida } })
        }
        const atualizada = projetarOrdem(await tx.ordemProducao.update({
          where: { id }, data: { status: dados.concluir ? "CONCLUIDA" : "EM_ANDAMENTO" }, select: selecao,
        }))
        if (!dados.concluir) return atualizada
        return comLotes(atualizada, await lotesDaOrdem(tx, id))
      }, { isolationLevel: "Serializable" })
    } catch (erro) {
      if (!erroPrisma(erro, "P2034")) throw erro
    }
  }
  throw conflito("ORDEM_CONCORRENTE", "A ordem ou o estoque mudou durante a operação. Confira os dados e tente novamente.")
}
