import { Suspense, type ReactNode } from "react"

import { Carregando } from "@/components/shell/carregando"
import { ShellDaPlataforma } from "@/components/shell/shell-da-plataforma"

export default function LayoutDaPlataforma({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<Carregando />}>
      <ShellDaPlataforma>{children}</ShellDaPlataforma>
    </Suspense>
  )
}
