import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"

import { FormularioInsumo } from "@/components/insumos/formulario-insumo"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo } from "@/lib/domain/permissoes"
import { listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { obterInsumo } from "@/lib/services/insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Editar insumo" }

/** RF-101 e RF-103: edição. A embalagem volta na unidade base (g, ml ou un), que é o que o banco guarda. */
export default function PaginaDeEdicaoDeInsumo({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDaEdicaoDeInsumo params={params} />
    </Suspense>
  )
}

async function ConteudoDaEdicaoDeInsumo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(contexto.papel)) redirect("/insumos")
  const [insumo, categorias] = await Promise.all([
    obterInsumo(contexto.tenantId, id, true),
    listarCategoriasDeInsumo(contexto.tenantId),
  ])
  if (!insumo) notFound()
  return (
    <FormularioInsumo
      insumoId={insumo.id}
      categoriasIniciais={categorias}
      inicial={{
        nome: insumo.nome,
        tipo: insumo.tipo,
        categoriaId: insumo.categoria?.id ?? null,
        unidadeEntrada: insumo.unidadeBase,
        embalagemQuantidade: insumo.embalagemQtde,
        embalagemPrecoCentavos: insumo.embalagemPrecoCentavos ?? 0,
        fatorCorrecao: insumo.fatorCorrecao,
        fatorCoccao: insumo.fatorCoccao,
        ativo: insumo.ativo,
      }}
    />
  )
}
