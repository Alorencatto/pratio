import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { FormularioInsumo } from "@/components/insumos/formulario-insumo"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo } from "@/lib/domain/permissoes"
import { listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Novo insumo" }

/** RF-101: cadastro. Quem só vê o catálogo volta para a lista. */
export default function PaginaNovoInsumo() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDoNovoInsumo />
    </Suspense>
  )
}

async function ConteudoDoNovoInsumo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(contexto.papel)) redirect("/insumos")
  const categorias = await listarCategoriasDeInsumo(contexto.tenantId)
  return (
    <FormularioInsumo
      categoriasIniciais={categorias}
      inicial={{
        nome: "",
        tipo: "INGREDIENTE",
        categoriaId: null,
        unidadeEntrada: "KG",
        embalagemQuantidade: 0,
        embalagemPrecoCentavos: 0,
        fatorCorrecao: 1,
        fatorCoccao: 1,
        ativo: true,
      }}
    />
  )
}
