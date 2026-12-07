"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { List, ListItem } from "@astryxdesign/core/List"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { formatarEnderecoResumo, linkMapaEndereco } from "@/lib/domain/cliente"
import type { ISODateString } from "@/lib/domain/datas"
import { clienteFoiAnonimizado } from "@/lib/domain/privacidade-do-cliente"
import { formatarTelefoneBR } from "@/lib/domain/telefone"
import { ROTULO_ORIGEM_CLIENTE } from "@/lib/domain/rotulos"
import type { OrigemCliente } from "@/lib/generated/prisma/enums"
import { atualizar, consultar, excluir } from "@/lib/http/cliente"

import { PainelPacotesDoCliente } from "@/components/pacotes/painel-pacotes-do-cliente"

import { HistoricoDePedidosCliente, type PedidoHistoricoItem } from "./historico-de-pedidos"

export interface ClienteDetalheDados {
  id: string
  nome: string
  telefone: string
  email: string | null
  documento: string | null
  observacoes: string | null
  origem: OrigemCliente
  tags: string[]
  consentimentoLgpdEm: string | Date | null
  aceitaMarketing: boolean
  ativo: boolean
  enderecos: {
    id: string
    apelido: string | null
    cep: string | null
    logradouro: string
    numero: string | null
    complemento: string | null
    bairro: string
    cidade: string
    uf: string
    referencia: string | null
    padrao: boolean
  }[]
  resumoPedidos: {
    totalPedidosElegiveis: number
    totalPedidosCancelados: number
    totalGastoCentavos: number
    ultimoPedidoEm: ISODateString | null
    criterio: string
  }
}

const formatarDataHora = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(d))

export function DetalheDoCliente({
  clienteInicial,
  pedidosIniciais,
  proximoCursorInicial,
  hoje,
  podeAnonimizar = false,
  pacotesIniciais,
  modelosPacote,
}: {
  clienteInicial: ClienteDetalheDados
  pedidosIniciais: PedidoHistoricoItem[]
  proximoCursorInicial: string | null
  hoje: ISODateString
  podeAnonimizar?: boolean
  pacotesIniciais?: {
    id: string
    nome: string
    saldoUnidades: number
    quantidadeUnidades: number
    precoCentavos: number
    status: string
    venceEm: string | null
    alertaVencimento: boolean
    alertaSaldoBaixo: boolean
  }[]
  modelosPacote?: { id: string; nome: string; precoCentavos: number; quantidadeUnidades: number }[]
}) {
  const router = useRouter()
  const [confirmandoAnonimizacao, setConfirmandoAnonimizacao] = useState(false)
  const [anonimizando, setAnonimizando] = useState(false)
  const [cliente, setCliente] = useState(clienteInicial)
  const [pedidos, setPedidos] = useState(pedidosIniciais)
  const [cursor, setCursor] = useState(proximoCursorInicial)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [atualizandoMkt, setAtualizandoMkt] = useState(false)
  const [erro, setErro] = useState("")

  const anonimizado = clienteFoiAnonimizado(cliente.telefone)

  async function anonimizar() {
    setAnonimizando(true)
    setErro("")
    try {
      await excluir(`/api/v1/clientes/${cliente.id}`)
      router.replace("/clientes")
      router.refresh()
    } catch (erro) {
      setErro(erro instanceof Error ? erro.message : "Não foi possível anonimizar o cadastro.")
      setAnonimizando(false)
    }
  }

  async function alternarMarketing() {
    setAtualizandoMkt(true)
    setErro("")
    try {
      const novoValor = !cliente.aceitaMarketing
      await atualizar(`/api/v1/clientes/${cliente.id}`, {
        nome: cliente.nome,
        telefone: cliente.telefone,
        email: cliente.email,
        documento: cliente.documento,
        observacoes: cliente.observacoes,
        origem: cliente.origem,
        tags: cliente.tags,
        ativo: cliente.ativo,
        aceitaMarketing: novoValor,
      })
      setCliente((atual) => ({ ...atual, aceitaMarketing: novoValor }))
    } catch (e) {
      setErro(
        e instanceof Error ? e.message : "Não foi possível atualizar a preferência de marketing.",
      )
    } finally {
      setAtualizandoMkt(false)
    }
  }

  async function carregarMaisPedidos() {
    if (!cursor || carregandoMais) return
    setCarregandoMais(true)
    setErro("")
    try {
      const resposta = await consultar<{ itens: PedidoHistoricoItem[]; proximoCursor: string | null }>(
        `/api/v1/clientes/${cliente.id}/pedidos?limite=20&cursor=${encodeURIComponent(cursor)}`,
      )
      setPedidos((atuais) => [...atuais, ...resposta.itens])
      setCursor(resposta.proximoCursor)
    } catch {
      setErro("Não foi possível carregar mais pedidos.")
    } finally {
      setCarregandoMais(false)
    }
  }

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} wrap="wrap" vAlign="center" hAlign="between">
            <HStack gap={3} wrap="wrap" vAlign="center">
              <Heading level={1}>{cliente.nome}</Heading>
              <StatusDot
                variant={cliente.ativo ? "success" : "neutral"}
                label={cliente.ativo ? "Ativo" : "Inativo"}
              />
            </HStack>
            <HStack gap={2} wrap="wrap">
              <Button label="Voltar" variant="secondary" href="/clientes" />
              {anonimizado ? null : <Button label="Editar" variant="secondary" href={`/clientes/${cliente.id}/editar`} />}
              {cliente.ativo ? (
                <Button
                  label="Novo pedido"
                  variant="primary"
                  href={`/pedidos/novo?clienteId=${cliente.id}`}
                />
              ) : null}
            </HStack>
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {erro ? (
              <Banner status="error" title="Atenção" description={erro} collapsible={false} />
            ) : null}

            <Card>
              <VStack gap={2}>
                <Heading level={2}>Resumo e contato</Heading>
                {anonimizado ? <Text>Dados de contato removidos.</Text> : <Text>Telefone: {formatarTelefoneBR(cliente.telefone)}</Text>}
                {cliente.email ? <Text>E-mail: {cliente.email}</Text> : null}
                {cliente.documento ? <Text>Documento: {cliente.documento}</Text> : null}
                <Text>Origem: {ROTULO_ORIGEM_CLIENTE[cliente.origem]}</Text>
                {cliente.tags.length > 0 ? <Text>Tags: {cliente.tags.join(", ")}</Text> : null}
                {cliente.observacoes ? (
                  <Text>Observações internas: {cliente.observacoes}</Text>
                ) : null}
              </VStack>
            </Card>

            {anonimizado ? null : <Card>
              <VStack gap={3}>
                <Heading level={2}>Privacidade (LGPD) e marketing</Heading>
                <Text>
                  Consentimento LGPD:{" "}
                  {cliente.consentimentoLgpdEm
                    ? `Registrado em ${formatarDataHora(cliente.consentimentoLgpdEm)}`
                    : "Não registrado (cliente legado)"}
                </Text>
                <HStack gap={3} wrap="wrap" vAlign="center">
                  <StatusDot
                    variant={cliente.aceitaMarketing ? "success" : "neutral"}
                    label={
                      cliente.aceitaMarketing
                        ? "Opt-in de marketing ativo"
                        : "Não aceita comunicações de marketing"
                    }
                  />
                  <Button
                    label={
                      cliente.aceitaMarketing ? "Revogar marketing" : "Registrar opt-in de marketing"
                    }
                    variant="secondary"
                    size="sm"
                    isLoading={atualizandoMkt}
                    onClick={() => void alternarMarketing()}
                  />
                </HStack>
                {podeAnonimizar ? confirmandoAnonimizacao ? (
                  <VStack gap={2}>
                    <Banner status="warning" title="Confirmar anonimização" description="Os dados do cliente e o acesso público aos pedidos antigos serão removidos. Os valores dos pedidos continuarão no histórico. Esta ação é irreversível." collapsible={false} />
                    <HStack gap={2} wrap="wrap">
                      <Button label="Confirmar anonimização" isLoading={anonimizando} onClick={() => void anonimizar()} />
                      <Button label="Cancelar anonimização" variant="secondary" isDisabled={anonimizando} onClick={() => setConfirmandoAnonimizacao(false)} />
                    </HStack>
                  </VStack>
                ) : <HStack><Button label="Anonimizar cliente" variant="secondary" onClick={() => setConfirmandoAnonimizacao(true)} /></HStack> : null}
              </VStack>
            </Card>}

            <Card>
              <VStack gap={3}>
                <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                  <Heading level={2}>Endereços</Heading>
                  <Button
                    label="Gerenciar endereços"
                    variant="secondary"
                    size="sm"
                    href={`/clientes/${cliente.id}/editar`}
                  />
                </HStack>
                {cliente.enderecos.length === 0 ? (
                  <EmptyState
                    isCompact
                    title="Nenhum endereço salvo"
                    description="Cadastre um endereço ou receba um pedido de entrega para salvar automaticamente."
                  />
                ) : (
                  <List hasDividers>
                    {cliente.enderecos.map((end) => {
                      const mapa = linkMapaEndereco(end)
                      return (
                        <ListItem
                          key={end.id}
                          label={`${end.apelido ? `${end.apelido} · ` : ""}${end.bairro}${end.padrao ? " (Padrão)" : ""}`}
                          description={[
                            formatarEnderecoResumo(end),
                            end.referencia ? `Ref.: ${end.referencia}` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                          endContent={
                            mapa ? (
                              <Link href={mapa} target="_blank">
                                Abrir mapa
                              </Link>
                            ) : undefined
                          }
                        />
                      )
                    })}
                  </List>
                )}
              </VStack>
            </Card>

            {pacotesIniciais && modelosPacote ? (
              <PainelPacotesDoCliente
                clienteId={cliente.id}
                pacotesIniciais={pacotesIniciais}
                modelos={modelosPacote}
              />
            ) : null}

            <HistoricoDePedidosCliente
              resumo={cliente.resumoPedidos}
              pedidos={pedidos}
              hoje={hoje}
              temMais={Boolean(cursor)}
              carregandoMais={carregandoMais}
              onCarregarMais={() => void carregarMaisPedidos()}
            />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
