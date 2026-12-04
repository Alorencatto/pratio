import { NextResponse } from "next/server"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const POST = rota<{ id: string }>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  await prismaDoTenant(contexto.tenantId).alertaInflacaoInsumo.updateMany({ where: { id: params.id, dispensadoEm: null }, data: { dispensadoEm: new Date() } })
  return NextResponse.json({ dispensado: true })
})
