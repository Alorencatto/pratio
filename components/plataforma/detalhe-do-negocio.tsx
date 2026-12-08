"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { AcoesDaAssinatura } from "@/components/plataforma/acoes-da-assinatura"
import { ConsumoCreditosNegocio } from "@/components/plataforma/consumo-creditos-negocio"
import { TimelineDoNegocio } from "@/components/plataforma/timeline-do-negocio"
import { TIPOS_DE_OPERACAO } from "@/lib/config/tipos-operacao"
import { formatarReais } from "@/lib/domain/rotulos"
import { postar } from "@/lib/http/cliente"
import type { listarAuditoriaDoNegocio, obterNegocioPlataforma } from "@/lib/services/plataforma/negocios"

type Detalhe = Awaited<ReturnType<typeof obterNegocioPlataforma>>
type Auditoria = Awaited<ReturnType<typeof listarAuditoriaDoNegocio>>

const ROTULO_STATUS: Record<string, string> = {
  TRIAL: "Em teste", ATIVO: "Ativo", SUSPENSO: "Suspenso", CANCELADO: "Cancelado",
}
const ROTULO_ASSINATURA: Record<string, string> = {
  TRIAL: "Em teste", CORTESIA: "Cortesia", ATIVA: "Ativa", INADIMPLENTE: "Inadimplente", CANCELADA: "Cancelada",
}
const ROTULO_ESTADO: Record<string, { label: string; variant: "success" | "warning" | "error" | "neutral" }> = {
  ILIMITADO: { label: "Ilimitado", variant: "neutral" },
  NORMAL: { label: "Normal", variant: "success" },
  AVISO: { label: "Aviso", variant: "warning" },
  ATINGIDO: { label: "Atingido", variant: "error" },
}
const ROTULO_MODULO: Record<string, string> = {
  NUTRICAO: "Nutrição", ENTREGAS: "Entregas", ASSINATURAS: "Assinaturas", ESTOQUE: "Estoque", FINANCEIRO: "Financeiro",
}

const formatador = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" })

function dataOuTraco(iso: string | null) {
  return iso ? formatador.format(new Date(iso)) : "—"
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return <HStack gap={2} wrap="wrap"><Text color="secondary">{rotulo}</Text><Text>{valor}</Text></HStack>
}

function BadgeUso({ estado, usado, limite }: { estado: string; usado: number; limite: number | null }) {
  const meta = ROTULO_ESTADO[estado] ?? { label: estado, variant: "neutral" as const }
  const texto = limite === null ? `${usado} · ${meta.label}` : `${usado}/${limite} · ${meta.label}`
  return <Badge label={texto} variant={meta.variant} />
}

export function DetalheDoNegocio({ inicial, auditoriaInicial }: { inicial: Detalhe; auditoriaInicial: Auditoria }) {
  const router = useRouter()
  const [dados, setDados] = useState(inicial)
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean }>()
  const { identidade, assinatura, uso, modulos, saude, creditos } = dados

  async function abrirPainel() {
    setOcupado(true)
    setAviso(undefined)
    try {
      const { destino } = await postar<{ destino: string }>("/api/v1/plataforma/suporte", {
        tenantId: identidade.id,
        motivo: `Suporte ao negócio ${identidade.nome}`,
      })
      router.push(destino)
    } catch (erro) {
      setAviso({ texto: erro instanceof Error ? erro.message : "Não foi possível abrir o painel.", erro: true })
      setOcupado(false)
    }
  }

  function aoAtualizar(proximo: Detalhe) {
    setDados(proximo)
    setAviso({ texto: "Alteração salva.", erro: false })
    router.refresh()
  }

  return (
    <VStack gap={4}>
      <HStack gap={3} wrap="wrap" vAlign="center">
        <Link href="/admin">← Negócios</Link>
        <Heading level={1}>{identidade.nome}</Heading>
        <Badge label={ROTULO_STATUS[identidade.status] ?? identidade.status} variant="neutral" />
        {assinatura ? <Badge label={ROTULO_ASSINATURA[assinatura.status] ?? assinatura.status} variant="info" /> : null}
      </HStack>
      {aviso ? <Banner title={aviso.texto} status={aviso.erro ? "error" : "success"} collapsible={false} /> : null}
      <HStack gap={3} wrap="wrap">
        <Button label="Abrir painel" variant="primary" isLoading={ocupado} onClick={() => void abrirPainel()} />
        <Text color="secondary" type="code">/{identidade.slug}</Text>
      </HStack>

      <Card padding={4}>
        <VStack gap={2}>
          <Heading level={2}>Identidade</Heading>
          <Linha rotulo="Dono" valor={identidade.donoNome ? `${identidade.donoNome} (${identidade.dono})` : identidade.dono} />
          <Linha rotulo="E-mail" valor={identidade.email ?? "—"} />
          <Linha rotulo="Telefone" valor={identidade.telefone ?? "—"} />
          <Linha rotulo="Tipo" valor={TIPOS_DE_OPERACAO[identidade.tipoOperacao as keyof typeof TIPOS_DE_OPERACAO]?.rotulo ?? identidade.tipoOperacao} />
          <Linha rotulo="Fuso" valor={identidade.timezone} />
          <Linha rotulo="Criado em" valor={dataOuTraco(identidade.criadoEm)} />
          <Linha rotulo="Trial até" valor={dataOuTraco(identidade.trialAteEm)} />
        </VStack>
      </Card>

      <Card padding={4}>
        <VStack gap={2}>
          <Heading level={2}>Assinatura</Heading>
          {assinatura ? <>
            <Linha rotulo="Plano" valor={`${assinatura.plano.nome} (${assinatura.plano.codigo}) · ${formatarReais(assinatura.plano.precoMensalCentavos)}/mês`} />
            <Linha rotulo="Status" valor={ROTULO_ASSINATURA[assinatura.status] ?? assinatura.status} />
            <Linha rotulo="Próxima cobrança" valor={dataOuTraco(assinatura.proximaCobrancaEm)} />
            <Linha rotulo="Inadimplente desde" valor={dataOuTraco(assinatura.inadimplenteDesdeEm)} />
            <Linha rotulo="Gateway" valor={assinatura.gateway ?? "—"} />
            <Linha rotulo="Cliente Asaas" valor={assinatura.gatewayClienteId ?? "—"} />
            <Linha rotulo="Assinatura Asaas" valor={assinatura.gatewayAssinaturaId ?? "—"} />
            <Linha rotulo="Override pedidos" valor={assinatura.overrides.limitePedidosMesOverride?.toString() ?? "—"} />
            <Linha rotulo="Override produtos" valor={assinatura.overrides.limiteProdutosOverride?.toString() ?? "—"} />
            <Linha rotulo="Override membros" valor={assinatura.overrides.limiteMembrosOverride?.toString() ?? "—"} />
          </> : <Text color="secondary">Sem assinatura cadastrada.</Text>}
        </VStack>
      </Card>

      <Card padding={4}>
        <VStack gap={2}>
          <Heading level={2}>Uso do plano</Heading>
          {uso ? <HStack gap={2} wrap="wrap" vAlign="center">
            <Text>Pedidos</Text><BadgeUso {...uso.pedidos} />
            <Text>Produtos</Text><BadgeUso {...uso.produtos} />
            <Text>Membros</Text><BadgeUso {...uso.membros} />
            {uso.creditosAssistente ? <>
              <Text>Créditos assistente</Text>
              <Badge
                label={
                  uso.creditosAssistente.limite === null
                    ? `${uso.creditosAssistente.usado} · Ilimitado`
                    : `${uso.creditosAssistente.usado}/${uso.creditosAssistente.limite} · ${
                      uso.creditosAssistente.estado === "OK" ? "Normal"
                        : uso.creditosAssistente.estado === "QUASE_NO_LIMITE" ? "Aviso"
                          : uso.creditosAssistente.estado === "ESGOTADO" ? "Esgotado" : uso.creditosAssistente.estado
                    }`
                }
                variant={
                  uso.creditosAssistente.estado === "ESGOTADO" ? "error"
                    : uso.creditosAssistente.estado === "QUASE_NO_LIMITE" ? "warning"
                      : uso.creditosAssistente.estado === "OK" ? "success" : "neutral"
                }
              />
            </> : null}
          </HStack> : <Text color="secondary">Sem dados de uso.</Text>}
        </VStack>
      </Card>

      <Card padding={4}>
        <VStack gap={2}>
          <Heading level={2}>Módulos</Heading>
          {modulos.temDivergencia ? <Banner title="Há divergência entre os módulos ativos e o plano." status="warning" collapsible={false} /> : null}
          {modulos.comparacao.map((item) => (
            <HStack key={item.modulo} gap={2} wrap="wrap" vAlign="center">
              <Text>{ROTULO_MODULO[item.modulo] ?? item.modulo}</Text>
              <Badge label={item.ativoNoTenant ? "Ativo" : "Inativo"} variant={item.ativoNoTenant ? "success" : "neutral"} />
              <Badge label={item.incluidoNoPlano ? "No plano" : "Fora do plano"} variant={item.incluidoNoPlano ? "info" : "neutral"} />
              {item.diverge ? <Badge label="Diverge" variant="warning" /> : null}
            </HStack>
          ))}
        </VStack>
      </Card>

      <Card padding={4}>
        <VStack gap={2}>
          <Heading level={2}>Saúde</Heading>
          <Linha rotulo="Último pedido" valor={saude.ultimoPedidoNumero ? `#${saude.ultimoPedidoNumero} · ${dataOuTraco(saude.ultimoPedidoEm)}` : "—"} />
          <Linha rotulo="Último acesso" valor={dataOuTraco(saude.ultimoAcessoEm)} />
          <Linha rotulo="Cardápio publicado" valor={saude.publicouCardapio ? `Sim · ${dataOuTraco(saude.cardapioPublicadoEm)}` : "Não"} />
          <Linha rotulo="Produto com custo" valor={saude.temProdutoComCusto ? "Sim" : "Não"} />
        </VStack>
      </Card>

      <ConsumoCreditosNegocio tenantId={identidade.id} inicial={creditos} aoAtualizar={aoAtualizar} />

      {assinatura ? (
        <AcoesDaAssinatura
          tenantId={identidade.id}
          assinatura={assinatura}
          trialAteEm={identidade.trialAteEm}
          temDivergenciaModulos={modulos.temDivergencia}
          aoAtualizar={aoAtualizar}
        />
      ) : null}

      <TimelineDoNegocio tenantId={identidade.id} inicial={auditoriaInicial} />
    </VStack>
  )
}
