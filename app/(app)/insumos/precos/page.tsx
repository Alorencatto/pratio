import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { PrecosEmLote } from "@/components/insumos/precos-em-lote"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo } from "@/lib/domain/permissoes"
import { esquemaFiltrosInsumos } from "@/lib/schemas/insumo"
import { listarInsumos } from "@/lib/services/insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Atualizar preços" }

const LIMITE_DO_LOTE = 200

/** RF-110: preços em lote. Só Dono e Gerente (seção 8.4). */
export default function PaginaDePrecosEmLote() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDePrecosEmLote />
    </Suspense>
  )
}

async function ConteudoDePrecosEmLote() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(contexto.papel)) redirect("/insumos")
  const pagina = await listarInsumos(
    contexto.tenantId,
    esquemaFiltrosInsumos.parse({ ativo: "true", limite: LIMITE_DO_LOTE }),
    true,
  )
  return <PrecosEmLote itens={pagina.itens} mostrandoParcial={pagina.proximoCursor !== null} />
}
