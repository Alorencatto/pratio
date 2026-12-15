import Decimal from "decimal.js"

import { hojeNoFuso, paraDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"
import { calcularMovimentacaoEstoque, LIMITE_ESTOQUE } from "@/lib/domain/estoque-insumo"
import { intervaloDaSemana } from "@/lib/domain/pendencias-nutricionais"
import { podeAcessarEstoque } from "@/lib/domain/permissoes"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { conflito, ErroDeNegocio, semPermissao } from "@/lib/http/erros"
import type { DadosContagemInicial } from "@/lib/schemas/contagem-inicial-estoque"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { movimentarLotes } from "./lotes-estoque"
import { obterNecessidadesDoPeriodo } from "./producao"

const MOTIVO_CONTAGEM_INICIAL = "Contagem inicial"

/**
 * Insumos usados em receitas, com mínimo sugerido pelo consumo da semana (#197).
 * Passo opcional do onboarding: pode ser pulado e retomado depois.
 */
export async function listarInsumosParaContagemInicial(tenantId: string, papel: PapelMembro) {
  if (!podeAcessarEstoque(papel)) throw semPermissao()
  const db = prismaDoTenant(tenantId)
  const tenant = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: { timezone: true, modulos: { where: { modulo: "ESTOQUE", ativo: true }, select: { id: true } } },
  })
  const hoje = hojeNoFuso(tenant.timezone)
  const semana = intervaloDaSemana(hoje)

  const itensReceita = await db.receitaItem.findMany({
    where: { insumoId: { not: null } },
    select: { insumoId: true },
    distinct: ["insumoId"],
  })
  const ids = itensReceita.map((i) => i.insumoId!).filter(Boolean)
  if (ids.length === 0) {
    return { estoqueAtivo: tenant.modulos.length > 0, hoje, itens: [] }
  }

  const insumos = await db.insumo.findMany({
    where: { id: { in: ids }, ativo: true },
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    select: {
      id: true,
      nome: true,
      unidadeBase: true,
      exigeValidade: true,
      estoque: { select: { qtdeAtual: true, qtdeMinima: true } },
    },
  })

  let consumoDaSemana = new Map<string, number>()
  try {
    const necessidades = await obterNecessidadesDoPeriodo(tenantId, papel, {
      de: semana.inicio,
      ate: semana.fim,
      incluirPendentes: false,
    })
    consumoDaSemana = new Map(
      necessidades.necessidades.map((n) => [n.insumoId, n.quantidadeNecessaria]),
    )
  } catch {
    // Sem pedidos ou ficha inválida: mínimo sugerido fica 0.
  }

  return {
    estoqueAtivo: tenant.modulos.length > 0,
    hoje,
    itens: insumos.map((insumo) => {
      const sugerido = consumoDaSemana.get(insumo.id) ?? 0
      return {
        id: insumo.id,
        nome: insumo.nome,
        unidade: insumo.unidadeBase,
        exigeValidade: insumo.exigeValidade,
        saldoAtual: insumo.estoque?.qtdeAtual.toString() ?? "0",
        minimoAtual: insumo.estoque?.qtdeMinima.toString() ?? "0",
        minimoSugerido: sugerido > 0 ? new Decimal(sugerido).toFixed(3) : "0",
      }
    }),
  }
}

/** Ativa o Estoque, grava saldos iniciais (AJUSTE) e mínimos. Sem custo na resposta. */
export async function registrarContagemInicial(
  tenantId: string,
  userId: string,
  papel: PapelMembro,
  dados: DadosContagemInicial,
) {
  if (!podeAcessarEstoque(papel) || (papel !== "DONO" && papel !== "GERENTE")) throw semPermissao()
  const db = prismaDoTenant(tenantId)

  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      const registrados = await db.$transaction(async (tx) => {
        await tx.tenantModulo.upsert({
          where: { tenantId_modulo: { tenantId, modulo: "ESTOQUE" } },
          create: { tenantId, modulo: "ESTOQUE", ativo: true },
          update: { ativo: true },
        })

        let contados = 0
        for (const item of dados.itens) {
          const insumo = await tx.insumo.findFirst({
            where: { id: item.insumoId, ativo: true },
            select: { id: true, unidadeBase: true, exigeValidade: true },
          })
          if (!insumo) {
            throw new ErroDeNegocio(422, "INSUMO_INVALIDO", "Um dos insumos da contagem não existe mais.")
          }
          if (insumo.unidadeBase === "UN" && !new Decimal(item.saldo).isInteger()) {
            throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", "Para insumos em unidades, informe uma quantidade inteira.")
          }
          if (item.minimo !== undefined && insumo.unidadeBase === "UN" && !new Decimal(item.minimo).isInteger()) {
            throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", "Para insumos em unidades, informe um mínimo inteiro.")
          }
          if (insumo.exigeValidade && item.validade === undefined && new Decimal(item.saldo).gt(0)) {
            throw new ErroDeNegocio(422, "VALIDADE_OBRIGATORIA", "Informe a validade dos insumos que exigem lote.")
          }

          const where = { insumoId: item.insumoId }
          const estoque = await tx.estoqueInsumo.findUnique({ where, select: { qtdeAtual: true } })
          const saldoAnterior = estoque?.qtdeAtual.toString() ?? "0"
          const { saldoAtual, quantidadeMovimentada } = calcularMovimentacaoEstoque(saldoAnterior, "AJUSTE", item.saldo)
          if (saldoAtual.lt(0)) throw conflito("SALDO_INSUFICIENTE", "O saldo não pode ficar negativo.")
          if (saldoAtual.gt(LIMITE_ESTOQUE)) throw conflito("SALDO_ACIMA_DO_LIMITE", "A quantidade ultrapassa o limite de saldo.")

          const qtdeAtual = saldoAtual.toFixed(3)
          const qtdeMinima = new Decimal(item.minimo ?? "0").toFixed(3)
          await tx.estoqueInsumo.upsert({
            where,
            create: { tenantId, ...where, qtdeAtual, qtdeMinima },
            update: { qtdeAtual, qtdeMinima },
          })

          if (!quantidadeMovimentada.isZero()) {
            await movimentarLotes(
              tx,
              {
                tenantId,
                userId,
                ...where,
                tipoItem: "INSUMO",
                tipo: "AJUSTE",
                motivo: MOTIVO_CONTAGEM_INICIAL,
              },
              saldoAnterior,
              qtdeAtual,
              {
                validade: item.validade,
                exigeValidade: insumo.exigeValidade,
              },
            )
            contados += 1
          } else if (item.minimo !== undefined) {
            await tx.auditLog.create({
              data: {
                tenantId,
                userId,
                entidade: "Insumo",
                entidadeId: item.insumoId,
                acao: "ALTERAR_ESTOQUE_MINIMO",
                depois: { qtdeMinima },
              },
            })
          }
        }
        return contados
      }, { isolationLevel: "Serializable" })

      await registrarAuditoria({
        tenantId,
        userId,
        entidade: "TenantModulo",
        entidadeId: tenantId,
        acao: "ATUALIZAR",
        depois: { modulo: "ESTOQUE", ativo: true, contagemInicial: true, itens: dados.itens.length, movimentados: registrados },
      })
      return { ok: true as const, movimentados: registrados }
    } catch (erro) {
      if (typeof erro !== "object" || !erro || !("code" in erro) || !["P2034", "P2002"].includes(String(erro.code))) throw erro
    }
  }
  throw conflito("ESTOQUE_CONCORRENTE", "O estoque mudou durante a operação. Confira o saldo e tente novamente.")
}

/** Dias distintos com marcação leve recentes — aviso no Hoje quando Estoque ainda está desligado (#197). */
export async function diasComMarcacaoLeveRecente(tenantId: string, hoje: ISODateString, janelaDias = 14): Promise<number> {
  const db = prismaDoTenant(tenantId)
  const desde = paraDataDoBanco(somarDias(hoje, -janelaDias))
  const linhas = await db.marcacaoProducao.findMany({
    where: { data: { gte: desde, lte: paraDataDoBanco(hoje) } },
    select: { data: true },
    distinct: ["data"],
  })
  return linhas.length
}
