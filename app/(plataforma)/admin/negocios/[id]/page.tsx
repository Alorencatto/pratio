import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { DetalheDoNegocio } from "@/components/plataforma/detalhe-do-negocio"
import { ErroDeNegocio } from "@/lib/http/erros"
import { listarAuditoriaDoNegocio, obterNegocioPlataforma } from "@/lib/services/plataforma/negocios"
import { exigirSuperAdminNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Detalhe do negócio" }
export const instant = false

async function Conteudo({ id }: { id: string }) {
  await exigirSuperAdminNaPagina()
  const detalhe = await obterNegocioPlataforma(id).catch((erro: unknown) => {
    if (erro instanceof ErroDeNegocio && erro.status === 404) notFound()
    throw erro
  })
  const auditoria = await listarAuditoriaDoNegocio(id)
  return <DetalheDoNegocio inicial={detalhe} auditoriaInicial={auditoria} />
}

export default async function PaginaDetalheDoNegocio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <Suspense fallback={<VStack gap={3}><Text color="secondary">Carregando negócio…</Text></VStack>}>
      <Conteudo id={id} />
    </Suspense>
  )
}
