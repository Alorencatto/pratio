import { Suspense, type ReactNode } from "react"
import { preinit } from "react-dom"

import { VStack } from "@astryxdesign/core/VStack"

import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

/**
 * Shell mínimo para folhas de leitura/impressão (RF-511): autentica o tenant,
 * carrega a marca e não monta menu lateral nem navegação inferior.
 */
export default function LayoutDaFolha({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <FolhaAutenticada>{children}</FolhaAutenticada>
    </Suspense>
  )
}

async function FolhaAutenticada({ children }: { children: ReactNode }) {
  await exigirContextoDoTenantNaPagina()
  preinit("/api/v1/negocio/marca.css", { as: "style", precedence: "marca-tenant", fetchPriority: "high" })
  return (
    <VStack className="pratio-marca-autenticada pratio-folha-impressao" gap={0}>
      {children}
    </VStack>
  )
}
