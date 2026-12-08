import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { Suspense } from "react"

import { ListaDePlanos } from "@/components/plataforma/lista-de-planos"
import { listarPlanosPlataforma } from "@/lib/services/plataforma/planos"
import { exigirSuperAdminNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Planos" }
export const instant = false

async function Conteudo() {
  await exigirSuperAdminNaPagina()
  const planos = await listarPlanosPlataforma()
  return <ListaDePlanos inicial={planos} />
}

export default function PaginaPlanos() {
  return (
    <Suspense fallback={<VStack gap={3}><Text color="secondary">Carregando planos…</Text></VStack>}>
      <Conteudo />
    </Suspense>
  )
}
