import Link from "next/link"
import { redirect } from "next/navigation"

import { Button } from "@/components/ui/button"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { lerConfiguracaoPesquisaMercado } from "@/lib/services/configuracao-pesquisa-mercado"
import { TODAS_FONTES_MERCADO } from "@/lib/services/plataforma/fontes-mercado"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

import { FormularioPesquisaMercado } from "./formulario-pesquisa-mercado"

export async function TelaPesquisaMercado({ editar }: { editar: boolean }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeVerCusto(contexto.papel)) redirect("/hoje")
  const configuracao = await lerConfiguracaoPesquisaMercado(contexto.tenantId)
  const mercados = TODAS_FONTES_MERCADO.map(({ codigo, nome }) => ({ codigo, nome }))

  return (
    <section className="compras-monitor mx-auto flex w-full max-w-5xl flex-col gap-5 p-4 md:p-6">
      <nav aria-label="Compras" className="flex flex-wrap gap-2">
        <Button variant="ghost" nativeButton={false} render={<Link href="/compras" />}>Compras</Button>
        <Button
          variant={editar ? "outline" : "secondary"}
          nativeButton={false}
          render={<Link href="/compras/pesquisa" aria-current={editar ? undefined : "page"} />}
        >
          Nova pesquisa
        </Button>
        <Button
          variant={editar ? "secondary" : "outline"}
          nativeButton={false}
          render={<Link href="/compras/configuracao" aria-current={editar ? "page" : undefined} />}
        >
          Configurar pesquisa
        </Button>
      </nav>
      <h1 className="text-2xl font-semibold">{editar ? "Configuração da pesquisa" : "Pesquisar preços de mercado"}</h1>
      <FormularioPesquisaMercado editar={editar} inicial={configuracao} mercados={mercados} />
    </section>
  )
}
