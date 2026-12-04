import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioProduto } from "@/components/produtos/formulario-produto"
import { Carregando } from "@/components/shell/carregando"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosReceitas } from "@/lib/schemas/receita"
import { listarReceitas } from "@/lib/services/receitas"
import { listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { listarInsumos } from "@/lib/services/insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Novo produto" }
export default function PaginaNovoProduto() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }
async function Conteudo() {
  const c = await exigirContextoDoTenantNaPagina()
  const [insumos, receitas, categorias] = await Promise.all([listarInsumos(c.tenantId, { ativo: "true", limite: 20 }, podeVerCusto(c.papel)), listarReceitas(c.tenantId, esquemaFiltrosReceitas.parse({ ativo: "true", limite: 20 }), false), listarCategoriasDeInsumo(c.tenantId, "PRODUTO")])
  const opcoes = [...insumos.itens.map((i) => ({ id: i.id, nome: i.nome, tipo: i.tipo, unidade: i.unidadeBase })), ...receitas.itens.map((r) => ({ id: r.id, nome: r.nome, tipo: "RECEITA", unidade: r.rendimentoUnidade as "G" | "KG" | "ML" | "L" | "UN" }))]
  return <FormularioProduto opcoes={opcoes} categorias={categorias} temNutricao={c.modulos.includes("NUTRICAO")} />
}
