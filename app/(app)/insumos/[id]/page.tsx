import { AjustesDoInsumo } from "@/components/insumos/ajustes-do-insumo"
import { EsqueletoDeDetalhe } from "@/components/comuns/esqueleto-de-detalhe"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { HistoricoDePreco } from "@/components/insumos/historico-de-preco"
import { listarHistoricoDeInsumo } from "@/lib/services/historico-de-insumo"
import { Suspense } from "react"

import { FormularioInsumo } from "@/components/insumos/formulario-insumo"
import { podeEditarCatalogo } from "@/lib/domain/permissoes"
import { listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { obterInsumo } from "@/lib/services/insumos"
import { obterCadastroNutricional } from "@/lib/services/insumos-nutricao"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { FormularioNutricionalInsumo } from "@/components/insumos/formulario-nutricional"
import { SecaoAlergenicos } from "@/components/insumos/secao-alergenicos"
import { obterAlergenicosDoInsumo } from "@/lib/services/alergenicos"

export const metadata: Metadata = { title: "Editar insumo" }

/** RF-101 e RF-103: edição. A embalagem volta na unidade base (g, ml ou un), que é o que o banco guarda. */
export default function PaginaDeEdicaoDeInsumo({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<EsqueletoDeDetalhe />}>
      <ConteudoDaEdicaoDeInsumo params={params} />
    </Suspense>
  )
}

async function ConteudoDaEdicaoDeInsumo({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, contexto] = await Promise.all([params, exigirContextoDoTenantNaPagina()])
  if (!podeEditarCatalogo(contexto.papel)) redirect("/insumos")
  const db = prismaDoTenant(contexto.tenantId)
  const nutricaoAtiva = contexto.modulos.includes("NUTRICAO")
  const [insumo, categorias, ajustes, fornecedores, cadastroNutricional, historico] = await Promise.all([
    obterInsumo(contexto.tenantId, id, true),
    listarCategoriasDeInsumo(contexto.tenantId),
    db.insumo.findFirst({ where: { id }, select: { fornecedorPadraoId: true, xicaraNaBase: true, colherNaBase: true } }),
    db.fornecedor.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true, telefone: true, observacoes: true, ativo: true } }),
    nutricaoAtiva ? obterCadastroNutricional(contexto.tenantId, id) : Promise.resolve(null),
    listarHistoricoDeInsumo(contexto.tenantId, id),
  ])
  if (!insumo || !ajustes) notFound()
  const alergenicos = nutricaoAtiva ? await obterAlergenicosDoInsumo(contexto.tenantId, id) : null
  return (
    <FormularioInsumo
      insumoId={insumo.id}
      categoriasIniciais={categorias}
      inicial={{
        nome: insumo.nome,
        tipo: insumo.tipo,
        categoriaId: insumo.categoria?.id ?? null,
        unidadeEntrada: insumo.unidadeBase,
        embalagemQuantidade: insumo.embalagemQtde,
        embalagemPrecoCentavos: insumo.embalagemPrecoCentavos ?? 0,
        fatorCorrecao: insumo.fatorCorrecao,
        fatorCoccao: insumo.fatorCoccao,
        ativo: insumo.ativo,
        exigeValidade: insumo.exigeValidade,
      }}
      conteudoNutricao={cadastroNutricional ? <FormularioNutricionalInsumo insumoId={id} cadastro={cadastroNutricional} /> : undefined}
      conteudoAlergenicos={alergenicos ? <SecaoAlergenicos insumoId={id} iniciais={alergenicos} podeEditar={podeEditarCatalogo(contexto.papel)} /> : undefined}
      conteudoAjustes={
        <VStack gap={4}>
          <Text>ID para importação: {insumo.id}</Text>
          <AjustesDoInsumo id={id} unidadeBase={insumo.unidadeBase} fornecedoresIniciais={fornecedores} fornecedorInicial={ajustes.fornecedorPadraoId} xicaraInicial={ajustes.xicaraNaBase?.toString() ?? ""} colherInicial={ajustes.colherNaBase?.toString() ?? ""} />
        </VStack>
      }
      conteudoHistorico={<HistoricoDePreco id={id} inicial={historico} />}
    />
  )
}
