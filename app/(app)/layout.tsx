import { Suspense, type ReactNode } from "react"

import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { ShellAutenticado } from "@/components/shell/shell-autenticado"

export default function LayoutDoApp({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <ShellAutenticado>{children}</ShellAutenticado>
    </Suspense>
  )
}
