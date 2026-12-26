import { Suspense } from "react"

import { TelaPesquisaMercado } from "@/components/compras/tela-pesquisa-mercado"
import { EsqueletoDeLista } from "@/components/comuns-v2/esqueleto-de-lista"

export const metadata = { title: "Pesquisar preços de mercado" }

export default function Pagina() {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <TelaPesquisaMercado editar={false} />
    </Suspense>
  )
}
