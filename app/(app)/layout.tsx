import { Suspense, type ReactNode } from "react"

import { Carregando } from "@/components/shell/carregando"
import { ShellAutenticado } from "@/components/shell/shell-autenticado"

export default function LayoutDoApp({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Carregando />}>
      <ShellAutenticado>{children}</ShellAutenticado>
    </Suspense>
  )
}
