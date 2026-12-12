import type { Prisma } from "@/lib/generated/prisma/client"
import type { TipoTaxaCanal } from "@/lib/generated/prisma/enums"
import type { PedidoIfoodDetalhe } from "@/lib/integrations/ifood/cliente-ifood"
import { criarPedidoNaTransacao } from "@/lib/services/pedidos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import {
  extrairTaxasDoPedidoIfood,
  mapearClienteDoPedidoIfood,
  mapearEntregaEDatas,
  mapearItensDoPedidoIfood,
  pagamentoOnlineDoPedidoIfood,
  totaisDoPedidoIfood,
} from "@/lib/services/integracoes/ifood/mapear-pedido"

const CLIENTE_GENERICO_NOME = "Cliente iFood"
const CLIENTE_GENERICO_TELEFONE = "+5500000000000"
async function garantirCliente(
  tx: Prisma.TransactionClient,
  tenantId: string,
  info: ReturnType<typeof mapearClienteDoPedidoIfood>,
) {
  if (info.usarGenerico || !info.telefone) {
    const existente = await tx.cliente.findFirst({
      where: { tenantId, telefone: CLIENTE_GENERICO_TELEFONE },
      select: { id: true },
    })
    if (existente) return { clienteId: existente.id, nomeExterno: info.nome }
    const criado = await tx.cliente.create({
      data: {
        tenantId,
        nome: CLIENTE_GENERICO_NOME,
        telefone: CLIENTE_GENERICO_TELEFONE,
        origem: "IFOOD",
        ativo: true,
      },
      select: { id: true },
    })
    return { clienteId: criado.id, nomeExterno: info.nome }
  }
  const existente = await tx.cliente.findFirst({
    where: { tenantId, telefone: info.telefone },
    select: { id: true },
  })
  if (existente) return { clienteId: existente.id, nomeExterno: null as string | null }
  const criado = await tx.cliente.create({
    data: {
      tenantId,
      nome: info.nome,
      telefone: info.telefone,
      origem: "IFOOD",
      ativo: true,
    },
    select: { id: true },
  })
  return { clienteId: criado.id, nomeExterno: null as string | null }
}

async function gravarTaxas(
  tx: Prisma.TransactionClient,
  tenantId: string,
  pedidoId: string,
  taxas: ReturnType<typeof extrairTaxasDoPedidoIfood>,
) {
  if (!taxas.length) return 0
  let soma = 0
  for (const taxa of taxas) {
    soma += taxa.valorCentavos
    await tx.pedidoTaxaCanal.create({
      data: {
        tenantId,
        pedidoId,
        tipo: taxa.tipo as TipoTaxaCanal,
        valorCentavos: taxa.valorCentavos,
        bancadoPor: taxa.bancadoPor,
        descricao: taxa.descricao,
        origem: "PEDIDO",
      },
    })
  }
  await tx.pedido.update({ where: { id: pedidoId }, data: { taxasCanalCentavos: soma } })
  return soma
}

export async function criarPedidoDePlaced(
  tenantId: string,
  detalhe: PedidoIfoodDetalhe,
  timezone: string,
) {
  const db = prismaDoTenant(tenantId)
  const mapeamentos = await db.mapeamentoItemExterno.findMany({
    where: { canal: "IFOOD", produtoId: { not: null } },
    select: { idItemExterno: true, produtoId: true },
  })
  const mapa = new Map(
    mapeamentos.filter((m) => m.produtoId).map((m) => [m.idItemExterno, m.produtoId!]),
  )
  const { mapeados, pendentes, precos } = mapearItensDoPedidoIfood(detalhe, mapa)
  const totais = totaisDoPedidoIfood(detalhe)
  const entrega = mapearEntregaEDatas(detalhe, timezone)
  const clienteInfo = mapearClienteDoPedidoIfood(detalhe)
  const taxas = extrairTaxasDoPedidoIfood(detalhe)
  const online = pagamentoOnlineDoPedidoIfood(detalhe)

  for (const p of pendentes) {
    await db.mapeamentoItemExterno.upsert({
      where: {
        tenantId_canal_idItemExterno: { tenantId, canal: "IFOOD", idItemExterno: p.idItemExterno },
      },
      create: {
        tenantId,
        canal: "IFOOD",
        idItemExterno: p.idItemExterno,
        nomeExterno: p.nome,
        produtoId: null,
      },
      update: { nomeExterno: p.nome },
    })
  }

  return db.$transaction(async (transacao) => {
    const tx = transacao as unknown as Prisma.TransactionClient
    const { clienteId, nomeExterno } = await garantirCliente(tx, tenantId, clienteInfo)
    const pedido = await criarPedidoNaTransacao(
      tx,
      tenantId,
      { userId: null, papel: "DONO" },
      {
        clienteId,
        dataEntrega: entrega.dataEntrega,
        tipoEntrega: entrega.tipoEntrega,
        janelaInicio: entrega.janelaInicio,
        janelaFim: entrega.janelaFim,
        enderecoEntrega: entrega.enderecoEntrega as never,
        taxaEntregaCentavos: totais.taxaEntregaCentavos,
        observacoes: detalhe.observations,
        itens: mapeados.map((i) => ({
          produtoId: i.produtoId,
          quantidade: i.quantidade,
          observacao: i.observacao,
        })),
        confirmarAoCriar: false,
      },
      { clienteId, confirmar: false, timezone },
      {
        canal: "IFOOD",
        chaveIdempotencia: `ifood:${detalhe.id}`,
        idExterno: detalhe.id,
        precos,
        totaisDoCanal: totais,
        itensExternosPendentes: pendentes,
        nomeClienteExterno: nomeExterno ?? undefined,
        descricaoCriacao: "Recebido do iFood",
        taxasCanalCentavos: taxas.reduce((s, t) => s + t.valorCentavos, 0),
      },
    )

    await tx.pedidoExterno.upsert({
      where: { tenantId_canal_idExterno: { tenantId, canal: "IFOOD", idExterno: detalhe.id } },
      create: {
        tenantId,
        canal: "IFOOD",
        idExterno: detalhe.id,
        pedidoId: pedido.id,
        payload: detalhe as unknown as Prisma.InputJsonValue,
      },
      update: { pedidoId: pedido.id, payload: detalhe as unknown as Prisma.InputJsonValue },
    })

    await gravarTaxas(tx, tenantId, pedido.id, taxas)

    if (online) {
      await tx.pagamento.create({
        data: {
          tenantId,
          pedidoId: pedido.id,
          metodo: "OUTRO",
          valorCentavos: totais.totalCentavos,
          status: "CONFIRMADO",
          gatewayId: detalhe.id,
          pagoEm: new Date(),
        },
      })
      await tx.pedido.update({ where: { id: pedido.id }, data: { statusPagamento: "PAGO" } })
    }

    if (pendentes.length) {
      await tx.pedidoEvento.create({
        data: {
          tenantId,
          pedidoId: pedido.id,
          tipo: "NOTA",
          descricao: `${pendentes.length} item(ns) do iFood sem mapeamento de produto`,
        },
      })
    }

    return pedido
  })
}
