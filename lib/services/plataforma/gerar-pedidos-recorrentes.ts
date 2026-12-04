import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { gerarRecorrencia } from "@/lib/services/gerar-recorrencias"
import * as Sentry from "@sentry/nextjs"

export async function gerarPedidosRecorrentes(agora = new Date()) {
  const tenants = await prisma.tenant.findMany({
    where: { modulos: { some: { modulo: "ASSINATURAS", ativo: true } } },
    select: { id: true },
  })
  let gerados = 0
  let falhas = 0
  for (const { id: tenantId } of tenants) {
    const regras = await prismaDoTenant(tenantId).assinaturaCliente.findMany({
      where: { encerradaEm: null, OR: [{ ativa: true }, { fimEm: { lt: agora } }] },
      select: { id: true },
    })
    for (const { id } of regras) {
      try {
        if (await gerarRecorrencia(tenantId, id, agora)) gerados++
      } catch (erro) {
        falhas++
        Sentry.captureException(erro)
      }
    }
  }
  return { gerados, falhas }
}
