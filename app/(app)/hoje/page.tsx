import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { Suspense } from "react"

import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { PainelDeHojeTela } from "@/components/hoje/painel-de-hoje"
import { ehDataValida, hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { podeAcessarEstoque } from "@/lib/domain/permissoes"
import { listarLotesDeEstoque } from "@/lib/services/consulta-de-lotes"
import { diasComMarcacaoLeveRecente } from "@/lib/services/contagem-inicial-estoque"
import { obterPainelDeHoje } from "@/lib/services/hoje"
import { obterNegocio } from "@/lib/services/negocio"
import { faltasDoProgresso, onboardingConcluido, progressoDeAtivacao } from "@/lib/services/onboarding"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Hoje" }
// O layout do app lê a sessão e pode redirecionar (sem tenant -> /admin). Sem tempo de cache, a
// validação de navegação instantânea não conclui; o bloqueio no servidor é o esperado aqui.
export const instant = false

export default function HojePage({ searchParams }: { searchParams: Promise<{ data?: string | string[] }> }) {
  return (
    <Suspense fallback={<EsqueletoDeLista linhas={4} />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Promise<{ data?: string | string[] }> }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  const [parametros, negocio, concluido, progresso] = await Promise.all([
    searchParams,
    obterNegocio(contexto.tenantId),
    onboardingConcluido(contexto.tenantId),
    progressoDeAtivacao(contexto.tenantId),
  ])
  const timezone = negocio?.timezone ?? "America/Sao_Paulo"
  const hoje = hojeNoFuso(timezone)
  const pedida = Array.isArray(parametros.data) ? parametros.data[0] : parametros.data
  const data = pedida && ehDataValida(pedida) ? (pedida as ISODateString) : hoje
  const comEstoque = contexto.modulos.includes("ESTOQUE")
  const [painel, lotes, diasComMarcacao] = await Promise.all([
    obterPainelDeHoje(contexto.tenantId, contexto.papel, data),
    comEstoque && podeAcessarEstoque(contexto.papel)
      ? listarLotesDeEstoque(contexto.tenantId, hoje)
      : Promise.resolve([]),
    !comEstoque && (contexto.papel === "DONO" || contexto.papel === "GERENTE")
      ? diasComMarcacaoLeveRecente(contexto.tenantId, hoje)
      : Promise.resolve(0),
  ])
  const faltas = faltasDoProgresso(progresso)
  const descricaoBanner = faltas.length
    ? `Ainda falta ${faltas.join(", ")}.`
    : "Termine a configuração inicial para liberar os próximos passos."
  const sugerirEstoque = !comEstoque && diasComMarcacao >= 3

  return (
    <VStack gap={5}>
      {concluido ? null : (
        <Banner
          status="info"
          title="Falta pouco para o seu negócio ficar pronto"
          description={descricaoBanner}
          collapsible={false}
          endContent={<Button label="Continuar configuração" href="/onboarding" variant="primary" size="sm" />}
        />
      )}
      {sugerirEstoque ? (
        <Banner
          status="warning"
          title="Estoque ainda desligado"
          description="A cozinha já marca o produzido há alguns dias só no caderno. Conte o saldo inicial para liberar lote, validade e baixa automática."
          collapsible={false}
          endContent={<Button label="Contar o estoque" href="/estoque/contagem-inicial" variant="primary" size="sm" />}
        />
      ) : null}
      <PainelDeHojeTela
        painel={painel}
        hoje={hoje}
        nomeUsuario={contexto.nome}
        timezone={timezone}
        lotes={lotes}
      />
    </VStack>
  )
}
