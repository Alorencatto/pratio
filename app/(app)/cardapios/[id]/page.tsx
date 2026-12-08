import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioCardapio } from "@/components/cardapios/formulario-cardapio"
import { EsqueletoDeDetalhe } from "@/components/comuns/esqueleto-de-detalhe"
import { daDataDoBanco, hojeNoFuso } from "@/lib/domain/datas"
import { listarProdutosParaCardapio, obterCardapio } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Editar cardápio" }
export default function PaginaCardapio({ params }: PageProps<"/cardapios/[id]">) { return <Suspense fallback={<EsqueletoDeDetalhe />}><Conteudo params={params} /></Suspense> }

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!["DONO", "GERENTE"].includes(contexto.papel)) redirect("/cardapios")
  const { id } = await params
  const [menu, produtos, negocio] = await Promise.all([
    obterCardapio(contexto.tenantId, id),
    listarProdutosParaCardapio(contexto.tenantId),
    prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { timezone: true } }),
  ])
  if (!menu) notFound()
  const inicial = {
    titulo: menu.titulo, tipo: menu.tipo, dataInicio: daDataDoBanco(menu.dataInicio), dataFim: daDataDoBanco(menu.dataFim),
    corteEm: menu.corteEm?.toISOString() ?? null, mensagemTopo: menu.mensagemTopo, sinalPercentual: menu.sinalPercentual,
    itens: menu.itens.map((item) => ({ produtoId: item.produtoId, data: item.data ? daDataDoBanco(item.data) : null, precoCentavos: item.precoCentavos, limiteQuantidade: item.limiteQuantidade })),
  }
  return <FormularioCardapio id={id} inicial={inicial} publicado={menu.publicado} produtos={produtos} timezone={negocio.timezone} hoje={hojeNoFuso(negocio.timezone)} />
}
