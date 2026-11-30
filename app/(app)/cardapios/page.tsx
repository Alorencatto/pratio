import { Suspense } from "react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { ListaDeCardapios } from "@/components/cardapios/lista-de-cardapios"
import { Carregando } from "@/components/shell/carregando"
import { env } from "@/lib/config/env"
import { listarCardapios } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Cardápios" }
export default function PaginaCardapios() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!["DONO", "GERENTE"].includes(contexto.papel)) redirect("/pedidos")
  const cardapios = await listarCardapios(contexto.tenantId)
  const negocio = await (await import("@/lib/tenant/prisma-tenant")).prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { slug: true } })
  const linhas = cardapios.map((menu) => ({
    id: menu.id, titulo: menu.titulo, tipo: menu.tipo,
    dataInicio: menu.dataInicio.toISOString().slice(0, 10), dataFim: menu.dataFim.toISOString().slice(0, 10),
    publicado: menu.publicado, totalItens: menu._count.itens, totalPedidos: menu._count.pedidos,
  }))
  return <ListaDeCardapios cardapios={linhas} slug={negocio.slug} urlBase={env().APP_URL} />
}
