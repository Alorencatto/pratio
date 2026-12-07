import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Heading } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { FiltrosDeProducao } from "@/components/producao/filtros-de-producao"
import { OrdemDoDia } from "@/components/producao/ordem-do-dia"
import { TelaDeProducao } from "@/components/producao/tela-de-producao"
import { hojeNoFuso } from "@/lib/domain/datas"
import { PERIODO_MAXIMO_ORDENS_EM_LOTE } from "@/lib/domain/ordens-producao-lote"
import { datasIniciaisDaProducao } from "@/lib/domain/producao"
import { listarDatasDoPeriodo } from "@/lib/domain/producao-quadro"
import { podeAcessarProducao } from "@/lib/domain/permissoes"
import { esquemaPeriodoDeProducao } from "@/lib/schemas/producao"
import { obterNegocio } from "@/lib/services/negocio"
import { obterOrdemDoDia } from "@/lib/services/ordens-producao"
import { obterProducaoCompleta } from "@/lib/services/producao"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Produção" }
export const instant = false

type Consulta = Record<string, string | string[] | undefined>

export default function PaginaDeProducao({ searchParams }: { searchParams: Promise<Consulta> }) {
  return (
    <Suspense fallback={<EsqueletoDeLista linhas={4} />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

const primeiro = (valor: string | string[] | undefined) => (Array.isArray(valor) ? valor[0] : valor)

async function Conteudo({ searchParams }: { searchParams: Promise<Consulta> }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarProducao(contexto.papel)) redirect("/hoje")
  const [consulta, negocio] = await Promise.all([searchParams, obterNegocio(contexto.tenantId)])
  const hoje = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")

  const datas = datasIniciaisDaProducao(hoje, { de: primeiro(consulta.de), ate: primeiro(consulta.ate) })
  const analise = esquemaPeriodoDeProducao.safeParse({
    ...datas,
    incluirPendentes: primeiro(consulta.incluirPendentes),
  })
  if (!analise.success) {
    return (
      <Layout
        contentWidth="100%"
        header={<LayoutHeader hasDivider><Heading level={1}>Produção</Heading></LayoutHeader>}
        content={
          <LayoutContent role="main">
            <VStack gap={4}>
              <Banner
                status="error"
                title="Período inválido"
                description={analise.error.issues[0]?.message ?? "Revise as datas informadas."}
                collapsible={false}
                endContent={<Button label="Ver a semana atual" href="/producao" variant="secondary" size="sm" />}
              />
              <FiltrosDeProducao periodo={{ de: hoje, ate: hoje, incluirPendentes: false }} hoje={hoje} />
            </VStack>
          </LayoutContent>
        }
      />
    )
  }

  const periodo = analise.data
  const comEstoque = contexto.modulos.includes("ESTOQUE")
  const diasDoPeriodo = listarDatasDoPeriodo(periodo.de, periodo.ate).length
  const exibirOrdem = periodo.de === periodo.ate && comEstoque
  const podeGerarOrdensDoPeriodo =
    comEstoque && periodo.de !== periodo.ate && diasDoPeriodo <= PERIODO_MAXIMO_ORDENS_EM_LOTE
  const [{ producao, necessidades, quadro, fichasTecnicas }, ordem] = await Promise.all([
    obterProducaoCompleta(contexto.tenantId, contexto.papel, periodo, hoje),
    exibirOrdem ? obterOrdemDoDia(contexto.tenantId, periodo.de) : null,
  ])
  return (
    <TelaDeProducao
      hoje={hoje}
      ordem={exibirOrdem ? (
        <OrdemDoDia key={`${contexto.tenantId}/${periodo.de}/${ordem?.id ?? ""}`} inicial={ordem} periodo={periodo} podeGerar={producao.produtos.length > 0} />
      ) : null}
      dados={{
        periodo,
        pedidos: producao.resumo.pedidos,
        unidades: producao.resumo.unidades,
        produtos: producao.produtos,
        quadro,
        fichasTecnicas,
        necessidades: necessidades.necessidades,
        podeMarcarProducao: !comEstoque,
        podeGerarOrdensDoPeriodo,
        ...("custoEstimadoCentavos" in producao.resumo ? { custoEstimadoCentavos: producao.resumo.custoEstimadoCentavos } : {}),
        ...("custoEstimadoCentavos" in necessidades ? { custoDeComprasCentavos: necessidades.custoEstimadoCentavos } : {}),
        // #140: custos separados de produção vs reposição
        ...("custoDaProducaoCentavos" in necessidades ? { custoDaProducaoCentavos: necessidades.custoDaProducaoCentavos } : {}),
        ...("custoDaReposicaoCentavos" in necessidades ? { custoDaReposicaoCentavos: necessidades.custoDaReposicaoCentavos } : {}),
      }}
    />
  )
}
