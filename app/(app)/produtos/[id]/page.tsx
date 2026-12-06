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
import { explicarNutricao } from "@/lib/services/explicacao-nutricional"
import { garantirCalculoNutricionalDoProduto } from "@/lib/services/garantir-calculo-nutricional"
import { obterProntidaoRotulo } from "@/lib/services/rotulagem"
import { obterAlergenicosDoProduto } from "@/lib/services/alergenicos"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Editar produto" }
export default function PaginaProduto({ params }: PageProps<"/produtos/[id]">) { return <Suspense fallback={<Carregando />}><Conteudo params={params} /></Suspense> }
async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(c.papel)) redirect("/produtos")
  const { id } = await params
  const nutricao = c.modulos.includes("NUTRICAO")
  // Recalcula antes da prontidão/explicação para não exibir badge "desatualizado" travado.
  const calculo = nutricao ? await garantirCalculoNutricionalDoProduto(c.tenantId, id) : null
  const [produto, insumos, receitas, categorias, explicacao, alergenicos, prontidao, negocio] = await Promise.all([
    obterProduto(c.tenantId, id, podeVerCusto(c.papel)),
    listarInsumos(c.tenantId, { ativo: "true", limite: 20 }, podeVerCusto(c.papel)),
    listarReceitas(c.tenantId, esquemaFiltrosReceitas.parse({ ativo: "true", limite: 20 }), false),
    listarCategoriasDeInsumo(c.tenantId, "PRODUTO"),
    nutricao ? explicarNutricao(c.tenantId, "produto", id) : Promise.resolve(null),
    nutricao ? obterAlergenicosDoProduto(c.tenantId, id) : Promise.resolve(null),
    nutricao ? obterProntidaoRotulo(c.tenantId, id) : Promise.resolve(null),
    obterNegocio(c.tenantId),
  ])
  if (!produto || !negocio) notFound()
  const opcoes = [...insumos.itens.map((i) => ({ id: i.id, nome: i.nome, tipo: i.tipo, unidade: i.unidadeBase })), ...receitas.itens.map((r) => ({ id: r.id, nome: r.nome, tipo: "RECEITA", unidade: r.rendimentoUnidade as "G" | "KG" | "ML" | "L" | "UN" }))]
  const unidadePorcao = produto.porcaoUnidade === "G" || produto.porcaoUnidade === "ML" || produto.porcaoUnidade === "UN" ? produto.porcaoUnidade : null
  const inicial = {
    nome: produto.nome,
    descricao: produto.descricao ?? undefined,
    tipo: produto.tipo,
    categoriaId: produto.categoriaId,
    clienteId: produto.clienteId,
    clienteNome: produto.cliente?.nome,
    clienteTelefone: produto.cliente?.telefone,
    rotuloUnidadeVenda: produto.rotuloUnidadeVenda,
    tempoPreparoMin: produto.tempoPreparoMin,
    validadeDias: produto.validadeDias,
    exigeValidade: produto.exigeValidade,
    margemAlvoPercent: produto.margemAlvoPercent?.toNumber(),
    precoVendaCentavos: produto.precoVendaCentavos,
    ativo: produto.ativo,
    pesoLiquidoG: produto.pesoLiquidoG?.toNumber() ?? null,
    porcaoQuantidade: produto.porcaoQuantidade?.toNumber() ?? null,
    porcaoUnidade: unidadePorcao,
    porcoesPorEmbalagem: produto.porcoesPorEmbalagem?.toNumber() ?? null,
    medidaCaseira: produto.medidaCaseira,
    exibirNutricional: produto.exibirNutricional,
    itens: produto.itens.map((i) => ({ insumoId: i.insumoId, receitaId: i.receitaId, quantidade: i.quantidade.toNumber(), unidade: i.unidade, ordem: i.ordem })),
  }
  return (
    <FormularioProduto
      id={id}
      inicial={inicial}
      opcoes={opcoes}
      categorias={categorias}
      calculoNutricional={calculo as CalculoNutricionalProduto | null}
      explicacao={explicacao}
      resumoAlergenicos={alergenicos as ResumoAlergenicosProdutoData | null}
      bloqueiosDoRotulo={prontidao}
      temNutricao={nutricao}
      marca={{
        logoUrl: negocio.logoUrl,
        nomeNegocio: negocio.nome,
        corPrimaria: negocio.corPrimaria,
        timezone: negocio.timezone,
      }}
    />
  )
}
