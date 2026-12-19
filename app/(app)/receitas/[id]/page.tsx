import { listarSubReceitas } from "@/lib/services/receitas"
import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioReceita } from "@/components/receitas/formulario-receita"
import type { CalculoNutricionalProduto } from "@/components/produtos/resumo-nutricional-produto"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { listarInsumos } from "@/lib/services/insumos"
import { obterReceita } from "@/lib/services/receitas"
import { obterResumoRendimentoDaReceita } from "@/lib/services/rendimento-real"
import { explicarNutricao } from "@/lib/services/explicacao-nutricional"
import { obterCalculoNutricional, recalcularReceitaNutricional } from "@/lib/services/nutricao"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Editar receita" }
export default async function PaginaReceita({ params }: PageProps<"/receitas/[id]">) { return <Suspense fallback={<Carregando />}><Conteudo params={params} /></Suspense> }
async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(c.papel)) redirect("/receitas")
  const { id } = await params
  const nutricao = c.modulos.includes("NUTRICAO")
  const [receita, pagina, subReceitas, rendimentoReal] = await Promise.all([obterReceita(c.tenantId, id, podeVerCusto(c.papel)), listarInsumos(c.tenantId, { ativo: "true", limite: 200 }, podeVerCusto(c.papel)), listarSubReceitas(c.tenantId, id, podeVerCusto(c.papel)), obterResumoRendimentoDaReceita(c.tenantId, id)])
  if (!receita) notFound()
  let calculo = nutricao ? await obterCalculoNutricional(c.tenantId, id, "receita") : null
  if (nutricao && !calculo && receita.itens.length > 0 && receita.rendimentoUnidade !== "UN") {
    try {
      await recalcularReceitaNutricional(c.tenantId, id)
      calculo = await obterCalculoNutricional(c.tenantId, id, "receita")
    } catch { /* permanece sem cache */ }
  }
  const explicacao = nutricao ? await explicarNutricao(c.tenantId, "receita", id) : null
  const inicial = { nome: receita.nome, descricao: receita.descricao ?? undefined, modoPreparo: receita.modoPreparo ?? undefined, rendimentoQtde: receita.rendimentoQtde, rendimentoUnidade: receita.rendimentoUnidade, perdaPercent: receita.perdaPercent, tempoPreparoMin: receita.tempoPreparoMin, validadeDias: receita.validadeDias, ativo: receita.ativo, itens: receita.itens.map((i) => ({ insumoId: i.insumoId, subReceitaId: i.subReceitaId, quantidade: i.quantidade, unidade: i.unidade, quantidadeEhBruta: i.quantidadeEhBruta, ordem: i.ordem })) }
  return <FormularioReceita subReceitas={subReceitas} id={id} inicial={inicial} rendimentoReal={rendimentoReal} calculoNutricional={calculo as CalculoNutricionalProduto | null} explicacao={explicacao} insumos={pagina.itens.map((i) => ({ id: i.id, nome: i.nome, tipo: i.tipo, unidadeBase: i.unidadeBase, xicaraNaBase: i.xicaraNaBase, colherNaBase: i.colherNaBase, custoPorUnidadeBaseCentavos: i.custoPorUnidadeBaseCentavos, fatorCorrecao: i.fatorCorrecao, fatorCoccao: i.fatorCoccao }))} />
}
