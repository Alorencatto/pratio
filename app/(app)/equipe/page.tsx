import { Suspense } from "react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { PainelDaEquipe } from "@/components/equipe/painel-da-equipe"
import { Carregando } from "@/components/shell/carregando"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { listarEquipe } from "@/lib/services/equipe"

export const metadata: Metadata = { title: "Equipe" }

export default function EquipePage() {
  return <Suspense fallback={<Carregando />}><ConteudoDaEquipe /></Suspense>
}

async function ConteudoDaEquipe() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (contexto.papel !== "DONO") redirect("/hoje")
  return <PainelDaEquipe inicial={await listarEquipe(contexto.tenantId)} />
}
