import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioProduto } from "@/components/produtos/formulario-produto"
import type { CalculoNutricionalProduto } from "@/components/produtos/resumo-nutricional-produto"
import type { ResumoAlergenicosProdutoData } from "@/components/produtos/resumo-alergenicos"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosReceitas } from "@/lib/schemas/receita"
import { listarReceitas } from "@/lib/services/receitas"
import { listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { listarInsumos } from "@/lib/services/insumos"
import { obterProduto } from "@/lib/services/produtos"
import { obterCalculoNutricional } from "@/lib/services/nutricao"
import { obterAlergenicosDoProduto } from "@/lib/services/alergenicos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Editar produto" }
export default function PaginaProduto({ params }: PageProps<"/produtos/[id]">) { return <Suspense fallback={<Carregando />}><Conteudo params={params} /></Suspense> }
async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(c.papel)) redirect("/produtos")
  const { id } = await params
  const [produto, insumos, receitas, categorias, calculo, alergenicos] = await Promise.all([obterProduto(c.tenantId, id, podeVerCusto(c.papel)), listarInsumos(c.tenantId, { ativo: "true", limite: 20 }, podeVerCusto(c.papel)), listarReceitas(c.tenantId, esquemaFiltrosReceitas.parse({ ativo: "true", limite: 20 }), false), listarCategoriasDeInsumo(c.tenantId, "PRODUTO"), c.modulos.includes("NUTRICAO") ? obterCalculoNutricional(c.tenantId, id) : Promise.resolve(null), c.modulos.includes("NUTRICAO") ? obterAlergenicosDoProduto(c.tenantId, id) : Promise.resolve(null)])
  if (!produto) notFound()
  const opcoes = [...insumos.itens.map((i) => ({ id: i.id, nome: i.nome, tipo: i.tipo, unidade: i.unidadeBase })), ...receitas.itens.map((r) => ({ id: r.id, nome: r.nome, tipo: "RECEITA", unidade: r.rendimentoUnidade as "G" | "KG" | "ML" | "L" | "UN" }))]
  const inicial = { nome: produto.nome, descricao: produto.descricao ?? undefined, tipo: produto.tipo, categoriaId: produto.categoriaId, rotuloUnidadeVenda: produto.rotuloUnidadeVenda, tempoPreparoMin: produto.tempoPreparoMin, validadeDias: produto.validadeDias, margemAlvoPercent: produto.margemAlvoPercent?.toNumber(), precoVendaCentavos: produto.precoVendaCentavos, ativo: produto.ativo, itens: produto.itens.map((i) => ({ insumoId: i.insumoId, receitaId: i.receitaId, quantidade: i.quantidade.toNumber(), unidade: i.unidade, ordem: i.ordem })) }
  return <FormularioProduto id={id} inicial={inicial} opcoes={opcoes} categorias={categorias} calculoNutricional={calculo as CalculoNutricionalProduto | null} resumoAlergenicos={alergenicos as ResumoAlergenicosProdutoData | null} />
}
