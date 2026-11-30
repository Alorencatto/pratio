import { preinit } from "react-dom"
import { Suspense, type ReactNode } from "react"

import { VStack } from "@astryxdesign/core/VStack"

/** A folha de marca chega no HTML inicial e só vale dentro desta vitrine. */
export default function LayoutDaVitrine({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  return <Suspense fallback={null}><VitrineComMarca params={params}>{children}</VitrineComMarca></Suspense>
}

async function VitrineComMarca({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params
  preinit(`/api/public/${slug}/marca.css`, { as: "style", precedence: "marca-tenant", fetchPriority: "high" })
  return (
    <VStack className={`pratio-marca-${slug}`} gap={0}>{children}</VStack>
  )
}
