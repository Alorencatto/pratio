import {
  podeAbaterPacote,
  produtoElegivelNoPacote,
  saldoUnidades,
  statusDerivadoDoPacote,
  totalItemComAbatimento,
  unidadesAAbater,
  valorApropriadoDoConsumo,
} from "@/lib/domain/pacote"
import { daDataDoBanco, hojeNoFuso } from "@/lib/domain/datas"
import { statusPagamentoDoPedido } from "@/lib/domain/pagamento"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { AbatimentoItemPedido } from "@/lib/schemas/pacote"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

type SnapshotLinha = {
  produtoId: string
  nomeSnapshot: string
  quantidade: number
  precoUnitarioCentavos: number
  custoDiretoUnitarioCentavos: number
  custoIndiretoUnitarioCentavos: number
  custoUnitarioCentavos: number
  totalCentavos: number
  observacao?: string | null
  indice: number
}

/**
 * Aplica abatimentos na mesma transação da criação do pedido.
 * Mutaciona `snapshot` (totais) e devolve o valor pago com pacote + consumos a gravar após os itens existirem.
 */
export async function planejarAbatimentosNaTransacao(
  tx: TransacaoDoTenant,
  tenantId: string,
  clienteId: string,
  timezone: string,
  snapshot: SnapshotLinha[],
  abatimentos: AbatimentoItemPedido[],
) {
  if (abatimentos.length === 0) {
    return { pagoComPacoteCentavos: 0, consumos: [] as { pacoteClienteId: string; indiceItem: number; unidades: number; valorApropriadoCentavos: number }[] }
  }
  const hoje = hojeNoFuso(timezone)
  const pacoteIds = [...new Set(abatimentos.map((a) => a.pacoteClienteId))]
  const pacotes = await tx.pacoteCliente.findMany({
    where: { id: { in: pacoteIds }, clienteId },
    include: { consumos: { where: { estornadoEm: null }, select: { unidades: true, valorApropriadoCentavos: true } } },
  })
  if (pacotes.length !== pacoteIds.length) {
    throw new ErroDeNegocio(422, "PACOTE_INVALIDO", "Pacote inexistente ou de outro cliente.")
  }
  const produtos = await tx.produto.findMany({
    where: { id: { in: snapshot.map((s) => s.produtoId) } },
    select: { id: true, categoriaId: true },
  })
  const mapaProduto = new Map(produtos.map((p) => [p.id, p]))
  const estado = new Map(
    pacotes.map((p) => {
      const saldo = saldoUnidades(p.quantidadeUnidades, p.consumos)
      const status = statusDerivadoDoPacote({
        statusGravado: p.status,
        saldo,
        venceEm: p.venceEm ? daDataDoBanco(p.venceEm) : null,
        hoje,
      })
      const ja = p.consumos.reduce((s, c) => s + c.unidades, 0)
      return [
        p.id,
        {
          pacote: p,
          saldo,
          status,
          unidadesJaConsumidas: ja,
        } as {
          pacote: (typeof pacotes)[number]
          saldo: number
          status: ReturnType<typeof statusDerivadoDoPacote>
          unidadesJaConsumidas: number
        },
      ] as const
    }),
  )

  const consumos: { pacoteClienteId: string; indiceItem: number; unidades: number; valorApropriadoCentavos: number }[] = []
  let pagoComPacoteCentavos = 0

  for (const abatimento of abatimentos) {
    const estadoPacote = estado.get(abatimento.pacoteClienteId)
    if (!estadoPacote) throw new ErroDeNegocio(422, "PACOTE_INVALIDO", "Pacote inexistente ou de outro cliente.")
    if (!podeAbaterPacote(estadoPacote.status, estadoPacote.saldo)) {
      throw new ErroDeNegocio(422, "PACOTE_INDISPONIVEL", "Este pacote está vencido, esgotado ou cancelado.")
    }
    const linha = snapshot.find((s) => s.produtoId === abatimento.produtoId && !consumos.some((c) => c.indiceItem === s.indice && c.pacoteClienteId === abatimento.pacoteClienteId))
      ?? snapshot.find((s) => s.produtoId === abatimento.produtoId)
    if (!linha) throw new ErroDeNegocio(422, "ITEM_AUSENTE", "Item do abatimento não está no pedido.")
    const produto = mapaProduto.get(abatimento.produtoId)
    if (!produto) throw naoEncontrado("Produto")
    const elegivel = produtoElegivelNoPacote(produto, {
      produtoIds: estadoPacote.pacote.produtoIdsElegiveis,
      categoriaIds: estadoPacote.pacote.categoriaIdsElegiveis,
    })
    if (!elegivel) {
      throw new ErroDeNegocio(422, "PRODUTO_NAO_ELEGIVEL", "Este produto não é elegível para o pacote.")
    }
    const unidades = unidadesAAbater(abatimento.unidades, linha.quantidade, estadoPacote.saldo)
    if (unidades <= 0) continue
    const valor = valorApropriadoDoConsumo({
      precoCentavos: estadoPacote.pacote.precoCentavos,
      quantidadeUnidades: estadoPacote.pacote.quantidadeUnidades,
      unidadesJaConsumidas: estadoPacote.unidadesJaConsumidas,
      unidadesAgora: unidades,
    })
    const totais = totalItemComAbatimento({
      quantidade: linha.quantidade,
      precoCatalogoCentavos: linha.precoUnitarioCentavos,
      unidadesAbatidas: unidades,
      valorApropriadoCentavos: valor,
    })
    const jaAbatidoNesteItem = consumos.filter((c) => c.indiceItem === linha.indice).reduce((s, c) => s + c.unidades, 0)
    if (jaAbatidoNesteItem > 0) {
      const valorExtra = valor
      const restantes = linha.quantidade - jaAbatidoNesteItem - unidades
      linha.totalCentavos = consumos.filter((c) => c.indiceItem === linha.indice).reduce((s, c) => s + c.valorApropriadoCentavos, 0)
        + valorExtra
        + Math.max(0, restantes) * linha.precoUnitarioCentavos
    } else {
      linha.totalCentavos = totais.totalCentavos
    }
    consumos.push({
      pacoteClienteId: abatimento.pacoteClienteId,
      indiceItem: linha.indice,
      unidades,
      valorApropriadoCentavos: valor,
    })
    pagoComPacoteCentavos += valor
    estadoPacote.saldo -= unidades
    estadoPacote.unidadesJaConsumidas += unidades
    if (estadoPacote.saldo <= 0) estadoPacote.status = "ESGOTADO"
  }

  return { pagoComPacoteCentavos, consumos }
}

export async function gravarConsumosDoPedido(
  tx: TransacaoDoTenant,
  tenantId: string,
  pedidoId: string,
  itensCriados: { id: string; indice: number }[],
  plano: Awaited<ReturnType<typeof planejarAbatimentosNaTransacao>>,
  timezone: string,
) {
  if (plano.consumos.length === 0) return
  const hoje = hojeNoFuso(timezone)
  for (const c of plano.consumos) {
    const item = itensCriados.find((i) => i.indice === c.indiceItem)
    if (!item) continue
    await tx.consumoPacote.create({
      data: {
        tenantId,
        pacoteClienteId: c.pacoteClienteId,
        pedidoId,
        pedidoItemId: item.id,
        unidades: c.unidades,
        valorApropriadoCentavos: c.valorApropriadoCentavos,
      },
    })
  }
  const porPacote = new Map<string, number>()
  for (const c of plano.consumos) {
    porPacote.set(c.pacoteClienteId, (porPacote.get(c.pacoteClienteId) ?? 0) + c.unidades)
  }
  for (const [pacoteId] of porPacote) {
    const pacote = await tx.pacoteCliente.findFirstOrThrow({
      where: { id: pacoteId },
      include: { consumos: { where: { estornadoEm: null }, select: { unidades: true } } },
    })
    const saldo = saldoUnidades(pacote.quantidadeUnidades, pacote.consumos)
    const status = statusDerivadoDoPacote({
      statusGravado: pacote.status === "CANCELADO" ? "CANCELADO" : "ATIVO",
      saldo,
      venceEm: pacote.venceEm ? daDataDoBanco(pacote.venceEm) : null,
      hoje,
    })
    if (status !== pacote.status) {
      await tx.pacoteCliente.update({ where: { id: pacoteId }, data: { status } })
    }
  }
  await tx.pedido.update({
    where: { id: pedidoId },
    data: {
      pagoComPacoteCentavos: plano.pagoComPacoteCentavos,
      statusPagamento: statusPagamentoDoPedido(
        (await tx.pedido.findFirstOrThrow({ where: { id: pedidoId }, select: { totalCentavos: true } })).totalCentavos,
        await tx.pagamento.findMany({ where: { pedidoId }, select: { valorCentavos: true, status: true } }),
        plano.pagoComPacoteCentavos,
      ),
    },
  })
}

export async function estornarConsumosDoPedido(
  tx: TransacaoDoTenant,
  tenantId: string,
  pedidoId: string,
  userId: string | null,
  timezone: string,
) {
  const consumos = await tx.consumoPacote.findMany({
    where: { pedidoId, estornadoEm: null },
  })
  if (consumos.length === 0) return
  const agora = new Date()
  const hoje = hojeNoFuso(timezone)
  await tx.consumoPacote.updateMany({
    where: { pedidoId, estornadoEm: null },
    data: { estornadoEm: agora },
  })
  const pacoteIds = [...new Set(consumos.map((c) => c.pacoteClienteId))]
  for (const pacoteId of pacoteIds) {
    const pacote = await tx.pacoteCliente.findFirstOrThrow({
      where: { id: pacoteId },
      include: { consumos: { where: { estornadoEm: null }, select: { unidades: true } } },
    })
    const saldo = saldoUnidades(pacote.quantidadeUnidades, pacote.consumos)
    const status = statusDerivadoDoPacote({
      statusGravado: pacote.status === "CANCELADO" ? "CANCELADO" : "ATIVO",
      saldo,
      venceEm: pacote.venceEm ? daDataDoBanco(pacote.venceEm) : null,
      hoje,
    })
    await tx.pacoteCliente.update({ where: { id: pacoteId }, data: { status } })
  }
  await tx.pedido.update({
    where: { id: pedidoId },
    data: { pagoComPacoteCentavos: 0 },
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "Pedido",
    entidadeId: pedidoId,
    acao: "ESTORNO_PACOTE",
    depois: { consumos: consumos.map((c) => ({ id: c.id, unidades: c.unidades })) },
  })
}
