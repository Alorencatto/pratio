import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioReceita } from "@/components/receitas/formulario-receita"
import { Carregando } from "@/components/shell/carregando"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { listarInsumos } from "@/lib/services/insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Nova receita" }
export default function PaginaNovaReceita() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }
async function Conteudo() {
  const c = await exigirContextoDoTenantNaPagina()
  const pagina = await listarInsumos(c.tenantId, { ativo: "true", limite: 20 }, podeVerCusto(c.papel))
  return <FormularioReceita insumos={pagina.itens.map((i) => ({ id: i.id, nome: i.nome, tipo: i.tipo, unidadeBase: i.unidadeBase, xicaraNaBase: i.xicaraNaBase, colherNaBase: i.colherNaBase }))} />
}
