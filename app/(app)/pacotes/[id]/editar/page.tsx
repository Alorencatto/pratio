import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"

import { FormularioModeloPacote } from "@/components/pacotes/formulario-modelo-pacote"
import { Carregando } from "@/components/shell/carregando"
import { podeGerenciarModelosDePacote } from "@/lib/domain/permissoes"
import { obterModeloPacote } from "@/lib/services/pacotes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Editar pacote" }

export default function PaginaEditarPacote({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeGerenciarModelosDePacote(contexto.papel)) redirect("/pacotes")
  const { id } = await params
  let modelo
  try {
    modelo = await obterModeloPacote(contexto.tenantId, id)
  } catch {
    notFound()
  }
  const db = prismaDoTenant(contexto.tenantId)
  const [produtos, categorias] = await Promise.all([
    db.produto.findMany({ where: { ativo: true }, select: { id: true, nome: true }, orderBy: { nome: "asc" }, take: 500 }),
    db.categoria.findMany({ where: { tipo: "PRODUTO" }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
  ])
  return (
    <FormularioModeloPacote
      inicial={{
        id: modelo.id,
        nome: modelo.nome,
        quantidadeUnidades: modelo.quantidadeUnidades,
        precoCentavos: modelo.precoCentavos,
        validadeDias: modelo.validadeDias,
        ativo: modelo.ativo,
        produtoIds: modelo.produtoIds,
        categoriaIds: modelo.categoriaIds,
        todosProdutos: modelo.todosProdutos,
        todasCategorias: modelo.todasCategorias,
      }}
      produtos={produtos}
      categorias={categorias}
    />
  )
}
