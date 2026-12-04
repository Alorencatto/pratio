import { env } from "@/lib/config/env"
import { enviarEmail } from "@/lib/integrations/email"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export async function avisarPedidoDaVitrine(tenantId: string, pedido: { id: string; numero: number }) {
  const destinatarios = await prismaDoTenant(tenantId).membership.findMany({
    where: { ativo: true, papel: { in: ["DONO", "GERENTE"] } },
    select: { user: { select: { email: true } } },
  })
  const link = new URL(`/pedidos/${pedido.id}`, env().APP_URL)
  const resultados = await Promise.allSettled(destinatarios.map(({ user }) => enviarEmail({
    para: user.email,
    assunto: `Novo pedido #${pedido.numero} na vitrine`,
    texto: `Abra o painel para revisar o pedido #${pedido.numero}: ${link}`,
  })))
  if (resultados.some((resultado) => resultado.status === "rejected")) {
    console.warn("Falha ao enviar aviso de pedido da vitrine.")
  }
}
