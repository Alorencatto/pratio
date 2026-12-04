import { redirect } from "next/navigation"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { listarSubReceitas } from "@/lib/services/receitas"
import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioReceita } from "@/components/receitas/formulario-receita"
import { Carregando } from "@/components/shell/carregando"
import { listarInsumos } from "@/lib/services/insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Nova receita" }
export default function PaginaNovaReceita() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }
async function Conteudo() {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(c.papel)) redirect("/receitas")
  const [pagina, subReceitas] = await Promise.all([listarInsumos(c.tenantId, { ativo: "true", limite: 200 }, podeVerCusto(c.papel)), listarSubReceitas(c.tenantId, undefined, podeVerCusto(c.papel))])
  return <FormularioReceita subReceitas={subReceitas} insumos={pagina.itens.map((i) => ({ id: i.id, nome: i.nome, tipo: i.tipo, unidadeBase: i.unidadeBase, xicaraNaBase: i.xicaraNaBase, colherNaBase: i.colherNaBase, custoPorUnidadeBaseCentavos: i.custoPorUnidadeBaseCentavos, fatorCorrecao: i.fatorCorrecao, fatorCoccao: i.fatorCoccao }))} />
}
