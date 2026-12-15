import { movimentarLotes } from "./lotes-estoque"
import { z } from "zod"
import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { calcularBaixasDaProducao } from "@/lib/domain/consumo-da-producao"
import { paraDecimal } from "@/lib/domain/decimal"
import {
  calcularDivergenciasDeEstoque,
  MOTIVO_SALDO_NAO_REGISTRADO,
  type DivergenciaDeInsumo,
} from "@/lib/domain/divergencia-estoque"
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

const selecao = {
  id: true, data: true, status: true,
  itens: {
    orderBy: { id: "asc" },
    select: {
      id: true, produtoId: true, qtdePlanejada: true, qtdeProduzida: true, consumoUnitario: true,
      produto: {
        select: {
          nome: true,
          validadeDias: true,
          exigeValidade: true,
          estoque: { select: { id: true } },
        },
      },
    },
  },
} as const

type Ordem = NonNullable<Awaited<ReturnType<typeof buscarOrdem>>>

export type LoteCriadoNaOrdem = {
  id: string
  produtoId: string
  nome: string
  codigo: string
  validade: ISODateString | null
  quantidade: number
}

function buscarOrdem(tenantId: string, data: ISODateString) {
  return prismaDoTenant(tenantId).ordemProducao.findFirst({ where: { data: paraDataDoBanco(data) }, select: selecao })
}

function projetarOrdem(ordem: Ordem, lotesCriados: LoteCriadoNaOrdem[] = []) {
  return {
    id: ordem.id, data: daDataDoBanco(ordem.data), status: ordem.status,
    itens: ordem.itens.map(({ id, produtoId, produto, qtdePlanejada, qtdeProduzida }) => ({
      id,
      produtoId,
      nome: produto.nome,
      qtdePlanejada,
      qtdeProduzida,
      estocavel: Boolean(produto.estoque),
      validadeDias: produto.validadeDias,
      exigeValidade: produto.exigeValidade,
    })),
    lotesCriados,
  }
}

export type OrdemDeProducaoData = ReturnType<typeof projetarOrdem>

export async function obterOrdemDoDia(tenantId: string, data: ISODateString) {
  const ordem = await buscarOrdem(tenantId, data)
  return ordem ? projetarOrdem(ordem) : null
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

const esquemaConsumo = z.array(z.object({
  insumoId: z.string(), quantidade: z.string(), unidade: z.enum(["G", "ML", "UN"]),
}))

function consumoDaOrdem(ordem: Ordem, produzidas: ReadonlyMap<string, { quantidade: number }>) {
  return calcularBaixasDaProducao(ordem.itens.map((item) => {
    const consumo = esquemaConsumo.safeParse(item.consumoUnitario)
    if (!consumo.success) throw conflito("ORDEM_SEM_FICHA", "A ordem não tem uma ficha de consumo registrada.")
    return { produzida: produzidas.get(item.id)!.quantidade, insumos: consumo.data }
  }))
}

async function baixarInsumosDaOrdem(
  tx: TransacaoDoTenant,
  entrada: {
    tenantId: string
    userId: string
    ordemId: string
    consumo: ReturnType<typeof consumoDaOrdem>
    registrarDivergencia: boolean
  },
) {
  const necessidades = []
  const saldos = new Map<string, string>()

  for (const { insumoId, unidade, baixa } of entrada.consumo) {
    const insumo = await tx.insumo.findFirst({
      where: { id: insumoId },
      select: { nome: true, unidadeBase: true, estoque: { select: { qtdeAtual: true } } },
    })
    if (!insumo || insumo.unidadeBase !== unidade) {
      throw conflito("UNIDADE_DA_ORDEM_ALTERADA", "A unidade de um insumo mudou após a geração da ordem.")
    }
    const saldoAnterior = insumo.estoque?.qtdeAtual.toString() ?? "0"
    saldos.set(insumoId, saldoAnterior)
    necessidades.push({ insumoId, nome: insumo.nome, unidade, baixa })
  }

  const divergencias = calcularDivergenciasDeEstoque(necessidades, saldos)
  if (divergencias.length > 0 && !entrada.registrarDivergencia) {
    throw new ErroDeNegocio(
      409,
      "SALDO_INSUFICIENTE",
      "Estoque insuficiente para concluir. Registre a entrada ou a divergência.",
      { details: divergencias as unknown as DivergenciaDeInsumo[] },
    )
  }

  const porId = new Map(divergencias.map((d) => [d.insumoId, d]))

  for (const { insumoId, unidade, baixa } of necessidades) {
    const saldoAnterior = saldos.get(insumoId)!
    const saldo = paraDecimal(saldoAnterior, "Saldo de estoque")
    const divergencia = porId.get(insumoId)
    const aBaixar = divergencia
      ? paraDecimal(divergencia.disponivel, `Disponível de ${divergencia.nome}`)
      : baixa
    const falta = divergencia
      ? paraDecimal(divergencia.falta, `Falta de ${divergencia.nome}`)
      : paraDecimal(0, "Falta")

    if (aBaixar.gt(0)) {
      const saldoAposProducao = saldo.minus(aBaixar)
      await tx.estoqueInsumo.update({
        where: { insumoId },
        data: { qtdeAtual: saldoAposProducao.toFixed(3) },
      })
      await movimentarLotes(
        tx,
        {
          tenantId: entrada.tenantId,
          userId: entrada.userId,
          insumoId,
          tipoItem: "INSUMO",
          tipo: "PRODUCAO",
          ordemProducaoId: entrada.ordemId,
        },
        saldoAnterior,
        saldoAposProducao.toFixed(3),
        { somenteVigentes: true, quantidadeNegativa: true },
      )
    }

    if (falta.gt(0)) {
      // Linha de AJUSTE só para CMV/auditoria: o saldo agregado já está em zero (ou no disponível baixado).
      const saldoBase = aBaixar.gt(0) ? "0.000" : saldoAnterior
      await tx.movimentacaoEstoque.create({
        data: {
          tenantId: entrada.tenantId,
          userId: entrada.userId,
          insumoId,
          tipoItem: "INSUMO",
          tipo: "AJUSTE",
          motivo: MOTIVO_SALDO_NAO_REGISTRADO,
          ordemProducaoId: entrada.ordemId,
          quantidade: falta.toFixed(unidade === "UN" ? 0 : 3),
          saldoAnterior: falta.plus(paraDecimal(saldoBase, "Base")).toFixed(3),
          saldoAtual: saldoBase,
        },
      })
      await tx.auditLog.create({
        data: {
          tenantId: entrada.tenantId,
          userId: entrada.userId,
          entidade: "Insumo",
          entidadeId: insumoId,
          acao: "DIVERGENCIA_PRODUCAO",
          depois: {
            motivo: MOTIVO_SALDO_NAO_REGISTRADO,
            ordemProducaoId: entrada.ordemId,
            falta: falta.toFixed(unidade === "UN" ? 0 : 3),
            unidade,
          },
        },
      })
    }
  }
}

/** RF-505/803. Quantidades, baixa e conclusão são confirmadas na mesma transação. */
export async function atualizarOrdem(tenantId: string, userId: string, id: string, dados: z.infer<typeof esquemaAtualizarOrdem>) {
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
          if (dados.concluir && ordem.itens.every((item) => itensEnviados.get(item.id)?.quantidade === item.qtdeProduzida)) return projetarOrdem(ordem)
          throw conflito("ORDEM_CONCLUIDA", "Esta ordem já foi concluída.")
        }

        if (dados.concluir) {
          await baixarInsumosDaOrdem(tx, {
            tenantId,
            userId,
            ordemId: id,
            consumo: consumoDaOrdem(ordem, itensEnviados),
            registrarDivergencia: Boolean(dados.registrarDivergencia),
          })
        }

        for (const item of ordem.itens) {
          const itemId = item.id
          const { quantidade: qtdeProduzida, validade, codigoLote } = itensEnviados.get(itemId)!
          if (dados.concluir) {
            await creditarProdutoDaOrdem(tx, tenantId, userId, id, item.produtoId, qtdeProduzida, ordem.data, { validade, codigoLote })
          }
          await tx.ordemProducaoItem.update({ where: { id: itemId }, data: { qtdeProduzida } })
        }
        const atualizada = await tx.ordemProducao.update({
          where: { id }, data: { status: dados.concluir ? "CONCLUIDA" : "EM_ANDAMENTO" }, select: selecao,
        })
        let lotesCriados: LoteCriadoNaOrdem[] = []
        if (dados.concluir) {
          const lotes = await tx.loteEstoque.findMany({
            where: { ordemProducaoId: id, tipoItem: "PRODUTO", quantidade: { gt: 0 } },
            orderBy: { id: "asc" },
            select: {
              id: true,
              produtoId: true,
              codigo: true,
              validade: true,
              quantidade: true,
              produto: { select: { nome: true } },
            },
          })
          lotesCriados = lotes.flatMap((lote) =>
            lote.produtoId
              ? [{
                  id: lote.id,
                  produtoId: lote.produtoId,
                  nome: lote.produto?.nome ?? "Produto",
                  codigo: lote.codigo,
                  validade: lote.validade ? daDataDoBanco(lote.validade) : null,
                  quantidade: Number(lote.quantidade),
                }]
              : [],
          )
        }
        return projetarOrdem(atualizada, lotesCriados)
      }, { isolationLevel: "Serializable" })
    } catch (erro) {
      if (!erroPrisma(erro, "P2034")) throw erro
    }
  }
  throw conflito("ORDEM_CONCORRENTE", "A ordem ou o estoque mudou durante a operação. Confira os dados e tente novamente.")
}
