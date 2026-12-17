import { z } from "zod"

import { calcularBaixasDaProducao } from "@/lib/domain/consumo-da-producao"
import { paraDecimal, type Decimal } from "@/lib/domain/decimal"
import { calcularMovimentacaoEstoque, LIMITE_ESTOQUE } from "@/lib/domain/estoque-insumo"
import {
  dividirBaixaNaDivergencia,
  MOTIVO_DIVERGENCIA_ESTOQUE,
  type DetalheDivergencia,
} from "@/lib/domain/divergencia-de-estoque"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { esquemaAtualizarOrdem } from "@/lib/schemas/producao"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import { movimentarLotes } from "./lotes-estoque"

const esquemaConsumo = z.array(z.object({
  insumoId: z.string(), quantidade: z.string(), unidade: z.enum(["G", "ML", "UN"]),
}))

type ConsumoDaProducao = ReturnType<typeof calcularBaixasDaProducao>

export function consumoDaOrdem(
  ordem: { itens: { id: string; consumoUnitario: unknown }[] },
  produzidas: ReadonlyMap<string, { quantidade: number }>,
) {
  return calcularBaixasDaProducao(ordem.itens.map((item) => {
    const consumo = esquemaConsumo.safeParse(item.consumoUnitario)
    if (!consumo.success) throw conflito("ORDEM_SEM_FICHA", "A ordem não tem uma ficha de consumo registrada.")
    return { produzida: produzidas.get(item.id)!.quantidade, insumos: consumo.data }
  }))
}

export interface BaixaPreparada {
  insumoId: string
  nome: string
  unidade: "G" | "ML" | "UN"
  baixa: Decimal
  saldoAnterior: string
  saldoExistente: Decimal
  faltante: Decimal
}

export async function prepararBaixas(
  tx: TransacaoDoTenant,
  consumos: ConsumoDaProducao,
  registrarDivergencia: boolean,
): Promise<BaixaPreparada[]> {
  const preparadas: BaixaPreparada[] = []
  const divergencias: DetalheDivergencia[] = []
  for (const { insumoId, unidade, baixa } of consumos) {
    const insumo = await tx.insumo.findFirst({
      where: { id: insumoId },
      select: { nome: true, unidadeBase: true, exigeValidade: true, estoque: { select: { qtdeAtual: true } } },
    })
    if (!insumo || insumo.unidadeBase !== unidade) {
      throw conflito("UNIDADE_DA_ORDEM_ALTERADA", "A unidade de um insumo mudou após a geração da ordem.")
    }
    const saldoAnterior = insumo.estoque?.qtdeAtual.toString() ?? "0"
    const { saldoExistente, faltante } = dividirBaixaNaDivergencia(saldoAnterior, baixa)
    if (faltante.gt(0) && !registrarDivergencia) {
      divergencias.push({
        insumoId, nome: insumo.nome, unidade, exigeValidade: insumo.exigeValidade,
        necessario: baixa.toFixed(3),
        saldo: paraDecimal(saldoAnterior, "Saldo de estoque").toFixed(3),
        faltante: faltante.toFixed(3),
      })
    }
    preparadas.push({ insumoId, nome: insumo.nome, unidade, baixa, saldoAnterior, saldoExistente, faltante })
  }
  if (divergencias.length > 0) {
    const nomes = divergencias.map((item) => item.nome).join(", ")
    throw new ErroDeNegocio(
      409,
      "SALDO_INSUFICIENTE",
      `Estoque insuficiente para ${nomes}. Registre a entrada ou conclua com divergência.`,
      { details: divergencias },
    )
  }
  return preparadas
}

export async function aplicarEntradasRapidas(
  tx: TransacaoDoTenant,
  tenantId: string,
  userId: string,
  entradas: z.infer<typeof esquemaAtualizarOrdem>["entradasRapidas"],
  consumos: ConsumoDaProducao,
): Promise<void> {
  const insumosDaOrdem = new Set(consumos.map(({ insumoId }) => insumoId))
  for (const entrada of entradas ?? []) {
    if (!insumosDaOrdem.has(entrada.insumoId)) {
      throw conflito("INSUMO_DA_ENTRADA_INVALIDO", "A entrada rápida deve ser de um insumo usado nesta produção.")
    }
    const insumo = await tx.insumo.findFirst({
      where: { id: entrada.insumoId, ativo: true },
      select: { unidadeBase: true, exigeValidade: true },
    })
    if (!insumo) throw naoEncontrado("Insumo ativo")
    if (insumo.unidadeBase === "UN" && !paraDecimal(entrada.quantidade, "Quantidade").isInteger()) {
      throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", "Para insumos em unidades, informe uma quantidade inteira.")
    }
    if (insumo.exigeValidade && !entrada.validade) {
      throw conflito("VALIDADE_OBRIGATORIA", "Informe a validade da entrada.")
    }

    const where = { insumoId: entrada.insumoId }
    const estoque = await tx.estoqueInsumo.findUnique({ where, select: { qtdeAtual: true } })
    const saldoAnterior = estoque?.qtdeAtual.toString() ?? "0"
    const { saldoAtual } = calcularMovimentacaoEstoque(saldoAnterior, "ENTRADA", entrada.quantidade)
    if (saldoAtual.gt(LIMITE_ESTOQUE)) {
      throw conflito("SALDO_ACIMA_DO_LIMITE", "A quantidade ultrapassa o limite de saldo.")
    }
    const qtdeAtual = saldoAtual.toFixed(3)
    await tx.estoqueInsumo.upsert({ where, create: { tenantId, ...where, qtdeAtual }, update: { qtdeAtual } })
    await movimentarLotes(tx, {
      tenantId, userId, ...where, tipoItem: "INSUMO", tipo: "ENTRADA",
      motivo: "Entrada rápida antes de concluir a produção",
    }, saldoAnterior, qtdeAtual, {
      validade: entrada.validade,
      codigoLote: entrada.codigoLote,
      exigeValidade: insumo.exigeValidade,
    })
  }
}

export async function registrarDivergenciaDaProducao(
  tx: TransacaoDoTenant,
  dados: {
    tenantId: string
    userId: string
    ordemProducaoId: string
    insumoId: string
    nome: string
    unidade: "G" | "ML" | "UN"
    quantidade: Decimal
  },
): Promise<void> {
  const quantidade = dados.quantidade.abs().toFixed(3)
  const movimento = await tx.movimentacaoEstoque.create({
    data: {
      tenantId: dados.tenantId,
      userId: dados.userId,
      tipoItem: "INSUMO",
      insumoId: dados.insumoId,
      tipo: "AJUSTE",
      motivo: MOTIVO_DIVERGENCIA_ESTOQUE,
      quantidade,
      // O CMV calcula a saída pelo delta; o saldo agregado permanece zerado.
      saldoAnterior: quantidade,
      saldoAtual: "0.000",
      ordemProducaoId: dados.ordemProducaoId,
    },
    select: { id: true },
  })
  await tx.auditLog.create({
    data: {
      tenantId: dados.tenantId,
      userId: dados.userId,
      entidade: "MovimentacaoEstoque",
      entidadeId: movimento.id,
      acao: "AJUSTE_DIVERGENCIA_PRODUCAO",
      depois: {
        motivo: MOTIVO_DIVERGENCIA_ESTOQUE,
        ordemProducaoId: dados.ordemProducaoId,
        insumoId: dados.insumoId,
        nome: dados.nome,
        unidade: dados.unidade,
        quantidade,
      },
    },
  })
}
