import { montarPixDoPedido } from "@/lib/domain/pix"
import { cobrancaDoPedido } from "@/lib/domain/sinal-do-pedido"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/** RF-311: monta o Pix do saldo a cobrar no painel. Só leitura — não altera status nem pagamentos. */
export async function obterPixDoPedido(tenantId: string, pedidoId: string) {
  const db = prismaDoTenant(tenantId)
  const [pedido, negocio] = await Promise.all([
    db.pedido.findFirst({
      where: { id: pedidoId },
      select: {
        numero: true,
        status: true,
        statusPagamento: true,
        totalCentavos: true,
        sinalCentavos: true,
        pagamentos: { select: { valorCentavos: true, status: true } },
      },
    }),
    db.tenant.findUnique({
      where: { id: tenantId },
      select: { chavePix: true, pixNomeRecebedor: true, pixCidadeRecebedor: true },
    }),
  ])
  if (!pedido) return null
  const cobranca = cobrancaDoPedido(pedido.totalCentavos, pedido.sinalCentavos, pedido.pagamentos)
  const copiaECola =
    pedido.status === "CANCELADO"
      ? null
      : montarPixDoPedido({
          chavePix: negocio?.chavePix,
          nomeRecebedor: negocio?.pixNomeRecebedor,
          cidadeRecebedor: negocio?.pixCidadeRecebedor,
          saldoCentavos: cobranca.valorCentavos,
          numeroPedido: pedido.numero,
        })
  return {
    numero: pedido.numero,
    status: pedido.status,
    statusPagamento: pedido.statusPagamento,
    chavePix: negocio?.chavePix ?? null,
    cobranca,
    pix: copiaECola ? { copiaECola, valorCentavos: cobranca.valorCentavos } : null,
  }
}
