import { EmptyState } from "@astryxdesign/core/EmptyState"
import { VStack } from "@astryxdesign/core/VStack"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { Suspense } from "react"
import { obterVitrinePublica } from "@/lib/services/vitrine-publica"
import { VitrineCardapio } from "@/components/cardapios/vitrine-cardapio"
import { Carregando } from "@/components/shell/carregando"

import { vitrineEstaSuspensa } from "@/lib/tenant/tenant-publico"

export const metadata: Metadata = { title: "Cardápio" }
export default async function PaginaVitrine({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<Carregando />}><Conteudo params={params} /></Suspense>
}
async function Conteudo({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const dados = await obterVitrinePublica(slug)
  if (!dados) {
    if (await vitrineEstaSuspensa(slug)) return <VStack padding={4}>
      <EmptyState title="Pedidos temporariamente indisponíveis" isCompact />
    </VStack>
    notFound()
  }
  return <VitrineCardapio slug={slug} negocio={dados.negocio} cardapio={dados.cardapio} />
}
