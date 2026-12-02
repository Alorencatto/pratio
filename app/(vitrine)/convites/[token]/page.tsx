import { Suspense } from "react"
import type { Metadata } from "next"

import { PaginaDoConvite } from "@/components/equipe/pagina-do-convite"
import { CascaAuth } from "@/components/auth/casca-auth"
import { obterConvitePublico } from "@/lib/auth/convites"

export const metadata: Metadata = { title: "Convite para equipe" }

export default function ConvitePage({ params }: { params: Promise<{ token: string }> }) {
  return <Suspense fallback={<CascaAuth titulo="Convite para equipe"><PaginaDoConvite token="" convite={null} /></CascaAuth>}><ConteudoDoConvite params={params} /></Suspense>
}

async function ConteudoDoConvite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const convite = await obterConvitePublico(token)
  return <CascaAuth titulo="Convite para equipe" subtitulo={convite ? `Você foi convidado para ${convite.nomeNegocio}` : undefined}><PaginaDoConvite token={token} convite={convite ? { nomeNegocio: convite.nomeNegocio, papel: convite.papel } : null} /></CascaAuth>
}
