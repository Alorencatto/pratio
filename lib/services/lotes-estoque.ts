import { randomUUID } from "node:crypto"
import Decimal from "decimal.js"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { alocarBaixa } from "@/lib/domain/lotes-estoque"
import type { Prisma } from "@/lib/generated/prisma/client"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

type Movimento = Omit<Prisma.MovimentacaoEstoqueUncheckedCreateInput, "quantidade" | "saldoAnterior" | "saldoAtual" | "loteId">
type DadosLote = {
  validade?: ISODateString
  codigoLote?: string
  exigeValidade?: boolean
  compraItemId?: string
  loteId?: string | null
  somenteVigentes?: boolean
  quantidadeNegativa?: boolean
  estornoSemLote?: boolean
  erroSaldo?: string
}

export async function hojeDoEstoque(tx: TransacaoDoTenant) {
  const negocio = await tx.tenant.findFirst({ select: { timezone: true } })
  return hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
}

/** Executar na mesma transação que atualiza o saldo agregado. */
export async function movimentarLotes(
  tx: TransacaoDoTenant,
  movimento: Movimento,
  saldoAnterior: string | number,
  saldoAtual: string | number,
  dados: DadosLote = {},
) {
  let saldo = new Decimal(saldoAnterior)
  const delta = new Decimal(saldoAtual).minus(saldo)
  const item = { tipoItem: movimento.tipoItem, insumoId: movimento.insumoId, produtoId: movimento.produtoId }
  const filtro = { tenantId: movimento.tenantId, ...item }
  const registrar = async (quantidade: Decimal, loteId?: string) => {
    const anterior = saldo
    saldo = anterior.plus(quantidade)
    return tx.movimentacaoEstoque.create({
      data: {
        ...movimento, loteId, saldoAnterior: anterior.toFixed(3), saldoAtual: saldo.toFixed(3),
        quantidade: (dados.quantidadeNegativa ? quantidade : quantidade.abs()).toFixed(3),
      },
      select: { id: true },
    })
  }
  if (delta.isZero()) return registrar(delta)
  if (delta.gt(0)) {
    if (dados.exigeValidade && !dados.validade) throw conflito("VALIDADE_OBRIGATORIA", "Informe a validade do lote.")
    const lote = dados.loteId
      ? await tx.loteEstoque.findFirst({ where: { ...filtro, id: dados.loteId }, select: { id: true } })
      : await tx.loteEstoque.create({
        data: {
          ...filtro, quantidade: delta.toFixed(3), codigo: dados.codigoLote ?? randomUUID(),
          validade: dados.validade && paraDataDoBanco(dados.validade), compraItemId: dados.compraItemId,
          ordemProducaoId: movimento.ordemProducaoId,
        },
        select: { id: true },
      })
    if (!lote) throw naoEncontrado("Lote")
    if (dados.loteId) await tx.loteEstoque.update({ where: { id: lote.id }, data: { quantidade: { increment: delta.toFixed(3) } } })
    return registrar(delta, dados.estornoSemLote ? undefined : lote.id)
  }

  const hoje = dados.somenteVigentes || (dados.loteId && movimento.tipo === "PERDA")
    ? await hojeDoEstoque(tx) : undefined
  const lotes = await tx.loteEstoque.findMany({
    where: {
      ...filtro, ...(dados.loteId ? { id: dados.loteId } : {}), quantidade: { gt: 0 },
      ...(dados.loteId && movimento.tipo === "PERDA" && hoje ? { validade: { lt: paraDataDoBanco(hoje) } } : {}),
    },
    select: { id: true, validade: true, quantidade: true, criadoEm: true },
  })
  const baixas = alocarBaixa(lotes.map((lote) => ({
    ...lote, quantidade: lote.quantidade.toString(), validade: lote.validade && daDataDoBanco(lote.validade),
  })), delta.abs().toFixed(3), dados.somenteVigentes ? hoje : undefined)
  if (!baixas) throw conflito(dados.erroSaldo ?? "SALDO_INSUFICIENTE", "O saldo utilizável é insuficiente para essa movimentação.")
  let primeiro: { id: string } | undefined
  for (const { id, quantidade } of baixas) {
    const alterados = await tx.loteEstoque.updateMany({
      where: { ...filtro, id, quantidade: { gte: quantidade.toFixed(3) } },
      data: { quantidade: { decrement: quantidade.toFixed(3) } },
    })
    if (!alterados.count) throw conflito("ESTOQUE_CONCORRENTE", "O lote mudou durante a operação. Tente novamente.")
    const registro = await registrar(quantidade.neg(), id)
    primeiro ??= registro
  }
  return primeiro!
}
