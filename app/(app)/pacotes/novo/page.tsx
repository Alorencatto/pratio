import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { FormularioModeloPacote } from "@/components/pacotes/formulario-modelo-pacote"
import { Carregando } from "@/components/shell/carregando"
import { podeGerenciarModelosDePacote } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Novo pacote" }

export default function PaginaNovoPacote() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeGerenciarModelosDePacote(contexto.papel)) redirect("/pacotes")
  const db = prismaDoTenant(contexto.tenantId)
  const [produtos, categorias] = await Promise.all([
    db.produto.findMany({ where: { ativo: true }, select: { id: true, nome: true }, orderBy: { nome: "asc" }, take: 500 }),
    db.categoria.findMany({ where: { tipo: "PRODUTO" }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
  ])
  return <FormularioModeloPacote produtos={produtos} categorias={categorias} />
}
