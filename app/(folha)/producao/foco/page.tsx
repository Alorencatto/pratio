import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { TelaModoFoco } from "@/components/producao/modo-foco/tela-modo-foco"
import type { ItemDoModoFoco } from "@/components/producao/modo-foco/tipos"
import { ehDataValida, hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { hrefVoltarDaProducaoFoco } from "@/lib/domain/producao-foco"
import { podeAcessarProducao } from "@/lib/domain/permissoes"
import { esquemaPeriodoDeProducao } from "@/lib/schemas/producao"
import { obterNegocio } from "@/lib/services/negocio"
import { listarProdutosEstocaveis, obterOrdemDoDia } from "@/lib/services/ordens-producao"
import { obterProducaoCompleta } from "@/lib/services/producao"
import { listarRendimentosEsperados } from "@/lib/services/rendimento-real"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Modo foco · Produção" }
export const instant = false

type Consulta = Record<string, string | string[] | undefined>

export default function PaginaModoFoco({ searchParams }: { searchParams: Promise<Consulta> }) {
  return (
    <Suspense fallback={<Text color="secondary">Carregando o modo foco…</Text>}>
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
  const dataBruta = primeiro(consulta.data) ?? hoje
  if (!ehDataValida(dataBruta)) {
    return (
      <VStack gap={4} padding={4}>
        <Heading level={1}>Modo foco</Heading>
        <Banner
          status="error"
          title="Data inválida"
          description="Informe a data no formato AAAA-MM-DD."
          collapsible={false}
          endContent={<Button label="Voltar à produção" href="/producao" variant="secondary" size="sm" />}
        />
      </VStack>
    )
  }

  const data = dataBruta as ISODateString
  const analise = esquemaPeriodoDeProducao.safeParse({
    de: data,
    ate: data,
    incluirPendentes: primeiro(consulta.incluirPendentes),
  })
  if (!analise.success) {
    return (
      <VStack gap={4} padding={4}>
        <Heading level={1}>Modo foco</Heading>
        <Banner
          status="error"
          title="Não foi possível abrir o modo foco"
          description={analise.error.issues[0]?.message ?? "Revise os parâmetros."}
          collapsible={false}
          endContent={<Button label="Voltar à produção" href="/producao" variant="secondary" size="sm" />}
        />
      </VStack>
    )
  }

  const periodo = analise.data
  const comEstoque = contexto.modulos.includes("ESTOQUE")
  const voltarHref = hrefVoltarDaProducaoFoco({ data, incluirPendentes: periodo.incluirPendentes })
  const [{ quadro, fichasTecnicas, preparos }, ordem] = await Promise.all([
    obterProducaoCompleta(contexto.tenantId, contexto.papel, periodo, hoje),
    comEstoque ? obterOrdemDoDia(contexto.tenantId, data) : null,
  ])
  const coluna = quadro[0]
  const porProduto = new Map(ordem?.itens.map((item) => [item.produtoId, item]) ?? [])
  const semOrdem = (coluna?.cartoes ?? []).map((cartao) => cartao.produtoId).filter((id) => !porProduto.has(id))
  const estocaveis = comEstoque ? await listarProdutosEstocaveis(contexto.tenantId, semOrdem) : new Set<string>()
  const rendimentosEsperados = await listarRendimentosEsperados(
    contexto.tenantId,
    (coluna?.cartoes ?? []).map((cartao) => {
      const daOrdem = porProduto.get(cartao.produtoId)
      const produzida = daOrdem?.qtdeProduzida ?? cartao.quantidadeConcluida
      return {
        produtoId: cartao.produtoId,
        quantidade: produzida > 0 ? produzida : cartao.quantidadePlanejada,
      }
    }),
  )

  const itens: ItemDoModoFoco[] = (coluna?.cartoes ?? []).map((cartao) => {
    const daOrdem = porProduto.get(cartao.produtoId)
    return {
      produtoId: cartao.produtoId,
      nome: cartao.nome,
      quantidadePlanejada: cartao.quantidadePlanejada,
      quantidadeProduzida: daOrdem?.qtdeProduzida ?? cartao.quantidadeConcluida,
      estocavel: daOrdem?.estocavel ?? estocaveis.has(cartao.produtoId),
      ...(daOrdem
        ? {
            itemOrdemId: daOrdem.id,
            exigeValidade: daOrdem.exigeValidade,
            validadeDias: daOrdem.validadeDias,
          }
        : {}),
    }
  })

  return (
    <TelaModoFoco
      dados={{
        data,
        incluirPendentes: periodo.incluirPendentes,
        comEstoque,
        ordemId: ordem?.id ?? null,
        ordemConcluida: ordem?.status === "CONCLUIDA",
        itens,
        fichasTecnicas,
        preparos,
        lotesIniciais: ordem?.lotes ?? [],
        rendimentosEsperados,
        voltarHref,
      }}
    />
  )
}
