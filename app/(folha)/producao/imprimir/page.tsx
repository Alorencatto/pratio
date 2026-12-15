import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { AcaoTentarDeNovoDaFolha, AcoesDaFolha } from "@/components/producao/acoes-da-folha"
import { FolhaDeProducaoView } from "@/components/producao/folha-de-producao"
import { hojeNoFuso } from "@/lib/domain/datas"
import { montarFolhaDeProducao } from "@/lib/domain/producao-impressao"
import { podeAcessarProducao } from "@/lib/domain/permissoes"
import { datasIniciaisDaProducao } from "@/lib/domain/producao"
import { esquemaPeriodoDeProducao } from "@/lib/schemas/producao"
import { obterNegocio } from "@/lib/services/negocio"
import { obterProducaoCompleta } from "@/lib/services/producao"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Imprimir produção" }
export const instant = false

type Consulta = Record<string, string | string[] | undefined>

export default function PaginaImprimirProducao({ searchParams }: { searchParams: Promise<Consulta> }) {
  return (
    <Suspense fallback={<Text color="secondary">Carregando a folha de produção…</Text>}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

const primeiro = (valor: string | string[] | undefined) => (Array.isArray(valor) ? valor[0] : valor)

function hrefProducao(periodo: { de: string; ate: string; incluirPendentes: boolean }) {
  const consulta = new URLSearchParams({
    de: periodo.de,
    ate: periodo.ate,
    incluirPendentes: String(periodo.incluirPendentes),
  })
  return `/producao?${consulta}`
}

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
      <VStack gap={4} padding={4}>
        <Heading level={1}>Imprimir produção</Heading>
        <Banner
          status="error"
          title="Período inválido"
          description={analise.error.issues[0]?.message ?? "Revise as datas informadas."}
          collapsible={false}
          endContent={<Button label="Voltar à produção" href="/producao" variant="secondary" size="sm" />}
        />
      </VStack>
    )
  }

  const periodo = analise.data
  const incluirPreparo = primeiro(consulta.incluirPreparo) === "true"
  const voltar = hrefProducao(periodo)

  let folha: ReturnType<typeof montarFolhaDeProducao> | null = null
  let preparosPorReceita: Awaited<ReturnType<typeof obterProducaoCompleta>>["preparosPorReceita"] = []
  let falhou = false
  try {
    const producao = await obterProducaoCompleta(
      contexto.tenantId,
      contexto.papel,
      periodo,
      hoje,
    )
    preparosPorReceita = producao.preparosPorReceita
    folha = montarFolhaDeProducao(producao.quadro, { fichas: producao.fichasTecnicas, incluirPreparo })
  } catch {
    falhou = true
  }

  if (falhou || !folha) {
    return (
      <VStack gap={4} padding={4} className="pratio-folha-nao-imprimir">
        <Heading level={1}>Imprimir produção</Heading>
        <Banner
          status="error"
          title="Não foi possível montar a folha"
          description="A consulta da produção falhou. Nada foi enviado à impressora."
          collapsible={false}
          endContent={<AcaoTentarDeNovoDaFolha />}
        />
        <Button label="Voltar à produção" href={voltar} variant="secondary" size="lg" />
      </VStack>
    )
  }

  return (
    <VStack gap={4} padding={4}>
      <AcoesDaFolha voltarHref={voltar} incluirPreparo={incluirPreparo} />
      <FolhaDeProducaoView
        folha={folha}
        periodo={periodo}
        hoje={hoje}
        incluirPendentes={periodo.incluirPendentes}
        preparosPorReceita={preparosPorReceita}
      />
    </VStack>
  )
}
