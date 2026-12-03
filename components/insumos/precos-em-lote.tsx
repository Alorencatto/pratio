"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutFooter, LayoutHeader } from "@astryxdesign/core/Layout"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import { useMemo, useState } from "react"

import { BannerDeErro } from "@/components/auth/erro-do-formulario"
import { DialogoDeImpacto, type ProdutoImpactado } from "@/components/insumos/dialogo-de-impacto"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { ErroApi, aplicarParcial } from "@/lib/http/cliente"
import type { ItemDeInsumo } from "@/lib/services/insumos"

import { formatarQuantidade, formatarReais, ROTULO_UNIDADE_BASE } from "./formatacao"
import { navegarParaListaDeInsumos } from "./navegar-para-lista"

type LinhaDaTabela = ItemDeInsumo & Record<string, unknown>

interface Props {
  itens: ItemDeInsumo[]
  /** Quando há mais insumos ativos do que a tela mostra de uma vez. */
  mostrandoParcial: boolean
}

/** RF-110: atualiza o preço de vários insumos de uma vez. Só grava os que mudaram, tudo ou nada. */
export function PrecosEmLote({ itens, mostrandoParcial }: Props) {
  const showToast = useToast()
  const [precos, setPrecos] = useState<Record<string, number>>(() =>
    Object.fromEntries(itens.map((i) => [i.id, i.embalagemPrecoCentavos ?? 0])),
  )
  const [salvando, setSalvando] = useState(false)
  const [erroGeral, setErroGeral] = useState("")
  const [alertas, setAlertas] = useState<{ nome: string; percentual: number }[]>([])
  const [impacto, setImpacto] = useState<ProdutoImpactado[]>([])

  const alterados = useMemo(
    () =>
      itens
        .filter((i) => precos[i.id] !== (i.embalagemPrecoCentavos ?? 0))
        .map((i) => ({ id: i.id, embalagemPrecoCentavos: precos[i.id] ?? 0 })),
    [itens, precos],
  )

  async function salvar() {
    setErroGeral("")
    setSalvando(true)
    try {
      const resultado = await aplicarParcial<{ produtosImpactados?: ProdutoImpactado[]; alertas?: { nome: string; percentual: number }[] }>("/api/v1/insumos/precos", { itens: alterados })
      showToast({ body: `${alterados.length} ${alterados.length === 1 ? "preço atualizado" : "preços atualizados"}`, uniqueID: "precos-em-lote" })
      if (resultado.produtosImpactados?.length || resultado.alertas?.length) { setAlertas(resultado.alertas ?? []); setImpacto(resultado.produtosImpactados ?? []); return }
      sessionStorage.setItem("insumos:toast", `${alterados.length} ${alterados.length === 1 ? "preço atualizado" : "preços atualizados"}`)
      navegarParaListaDeInsumos()
    } catch (erro) {
      setErroGeral(erro instanceof ErroApi ? erro.message : "Não foi possível salvar os preços. Nenhum foi alterado.")
    } finally {
      setSalvando(false)
    }
  }

  const colunas: TableColumn<LinhaDaTabela>[] = [
    { key: "nome", header: "Insumo", renderCell: (item) => item.nome },
    {
      key: "embalagem",
      header: "Embalagem",
      renderCell: (item) => `${formatarQuantidade(item.embalagemQtde)} ${ROTULO_UNIDADE_BASE[item.unidadeBase]}`,
    },
    {
      key: "atual",
      header: "Preço atual",
      renderCell: (item) => formatarReais(item.embalagemPrecoCentavos ?? 0),
    },
    {
      key: "novo",
      header: "Novo preço",
      renderCell: (item) => (
        <CampoMoeda
          label={`Novo preço de ${item.nome}`}
          value={precos[item.id] ?? 0}
          onChange={(centavos) => setPrecos((atuais) => ({ ...atuais, [item.id]: centavos }))}
        />
      ),
    },
  ]

  return (
    <form
      onSubmit={(evento) => {
        evento.preventDefault()
        if (alterados.length > 0) void salvar()
      }}
      noValidate
    >
      {impacto.length || alertas.length ? <DialogoDeImpacto alertas={alertas} itens={impacto} onClose={() => { setImpacto([]); setAlertas([]); sessionStorage.setItem("insumos:toast", `${alterados.length} ${alterados.length === 1 ? "preço atualizado" : "preços atualizados"}`); navegarParaListaDeInsumos() }} /> : null}
      <Layout
        contentWidth={960}
        header={
          <LayoutHeader hasDivider>
            <HStack gap={3} vAlign="center">
              <Button label="Voltar" variant="ghost" href="/insumos" />
              <Heading level={1}>Atualizar preços</Heading>
            </HStack>
          </LayoutHeader>
        }
        content={
          <LayoutContent role="main">
            <VStack gap={5}>
              <BannerDeErro mensagem={erroGeral} />
              {mostrandoParcial ? (
                <Banner
                  status="info"
                  title="Mostrando os primeiros 200 insumos ativos"
                  description="Para os demais, edite o insumo na lista."
                  collapsible={false}
                />
              ) : null}
              <Text type="supporting">Altere só os preços que mudaram. Ao salvar, o histórico de preços é registrado.</Text>
              {itens.length === 0 ? (
                <EmptyState title="Nenhum insumo ativo" description="Cadastre insumos para atualizar os preços aqui." />
              ) : (
                <Table data={itens as LinhaDaTabela[]} columns={colunas} idKey="id" density="balanced" />
              )}
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter hasDivider>
            <HStack gap={3} hAlign="end">
              <Text type="supporting">{alterados.length === 0 ? "Nenhum preço alterado" : `${alterados.length} alterado(s)`}</Text>
              <Button label="Salvar preços" type="submit" variant="primary" isDisabled={alterados.length === 0} isLoading={salvando} />
            </HStack>
          </LayoutFooter>
        }
      />
    </form>
  )
}
