"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { TZDate } from "@date-fns/tz"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { TextArea } from "@astryxdesign/core/TextArea"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useToast } from "@astryxdesign/core/Toast"
import { VStack } from "@astryxdesign/core/VStack"
import type { TipoCardapio } from "@/lib/generated/prisma/enums"
import { datasDoPeriodo, horaLocalParaInstante } from "@/lib/domain/cardapio"
import { formatarMoeda } from "@/lib/domain/formatacao"
import { atualizar, consultar, ErroApi, postar } from "@/lib/http/cliente"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { AbasDeFormulario } from "@/components/comuns/abas-de-formulario"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
interface Produto { id: string; nome: string; precoVendaCentavos: number; capacidadeDiaria: number | null; rotuloUnidadeVenda: string; nutricao?: { estado: string; resumo: string } | null }
interface Item { produtoId: string; data: string | null; precoCentavos: number | null; limiteQuantidade: number | null }
interface Inicial { sinalPercentual?: number | null; titulo: string; tipo: TipoCardapio; dataInicio: string; dataFim: string; corteEm: string | null; mensagemTopo: string | null; itens: Item[] }

function horaLocal(iso: string | null, timezone: string) {
  if (!iso) return ""
  const data = new TZDate(iso, timezone)
  const partes = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(data)
  return partes.replace(" ", "T")
}

export function FormularioCardapio({ produtos, timezone, hoje, id, inicial, publicado = false }: { produtos: Produto[]; timezone: string; hoje: string; id?: string; inicial?: Inicial; publicado?: boolean }) {
  const router = useRouter()
  const showToast = useToast()
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "")
  const [tipo, setTipo] = useState<TipoCardapio>(inicial?.tipo ?? "SEMANA")
  const [dataInicio, setDataInicio] = useState(inicial?.dataInicio ?? hoje)
  const [dataFim, setDataFim] = useState(inicial?.dataFim ?? hoje)
  const [corteEm, setCorteEm] = useState(inicial?.corteEm ? horaLocal(inicial.corteEm, timezone) : "")
  const [sinal, setSinal] = useState(inicial?.sinalPercentual?.toString() ?? "")
  const [mensagemTopo, setMensagemTopo] = useState(inicial?.mensagemTopo ?? "")
  const [itens, setItens] = useState<Item[]>(inicial?.itens ?? [])
  const [estaPublicado, setEstaPublicado] = useState(publicado)
  const [erro, setErro] = useState("")
  const [puladas, setPuladas] = useState<string[]>([])
  const [salvando, setSalvando] = useState(false)
  const [alternandoPublicacao, setAlternandoPublicacao] = useState(false)
  const [abaAtiva, setAbaAtiva] = useState("periodo")
  const datas = datasDoPeriodo(dataInicio, dataFim)
  const opcoesData = [{ value: "*", label: "Todo o período" }, ...datas.map((data) => ({ value: data, label: new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(new Date(`${data}T00:00:00Z`)) }))]

  function atualizarItem(indice: number, mudanca: Partial<Item>) {
    setItens((atuais) => atuais.map((item, i) => i === indice ? { ...item, ...mudanca } : item))
  }

  async function alternarPublicacao() {
    if (!id) return
    setErro("")
    setAlternandoPublicacao(true)
    const acao = estaPublicado ? "despublicar" : "publicar"
    try {
      await postar(`/api/v1/cardapios/${id}/${acao}`)
      const proximo = !estaPublicado
      setEstaPublicado(proximo)
      showToast({ body: proximo ? "Cardápio publicado" : "Cardápio despublicado", uniqueID: "cardapio-publicacao" })
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível atualizar a publicação do cardápio.")
    } finally {
      setAlternandoPublicacao(false)
    }
  }

  async function salvar() {
    setErro("")
    const percentual = sinal.trim()
    if (tipo === "ENCOMENDA" && percentual && !/^(100|[0-9]{1,2})$/.test(percentual)) {
      setErro("Informe um percentual inteiro de 0 a 100.")
      return
    }
    const limiteInvalido = itens.find((item) => item.limiteQuantidade !== null && (!Number.isInteger(item.limiteQuantidade) || item.limiteQuantidade < 1 || item.limiteQuantidade > 9999))
    if (limiteInvalido) {
      setErro("Informe um limite de unidades inteiro entre 1 e 9.999.")
      setAbaAtiva("produtos")
      return
    }
    const precoInvalido = itens.find((item) => item.precoCentavos !== null && item.precoCentavos < 1)
    if (precoInvalido) {
      setErro("Informe um preço maior que zero para os produtos com preço personalizado.")
      setAbaAtiva("produtos")
      return
    }
    setSalvando(true)
    try {
      const dados = {
        titulo, tipo, dataInicio, dataFim,
        corteEm: corteEm ? horaLocalParaInstante(corteEm, timezone).toISOString() : null,
        sinalPercentual: tipo === "ENCOMENDA" && percentual ? Number(percentual) : null,
        mensagemTopo: mensagemTopo || null,
        itens: itens.filter((item) => item.produtoId).map((item) => ({ ...item, data: item.data || null })),
      }
      const resultado = id
        ? await atualizar(`/api/v1/cardapios/${id}`, dados)
        : await postar<{ id: string }>("/api/v1/cardapios", dados)
      showToast({ body: id ? "Cardápio atualizado" : "Cardápio criado", uniqueID: "cardapio-salvo" })
      router.push(id ? "/cardapios" : `/cardapios/${"id" in resultado ? resultado.id : ""}`)
      router.refresh()
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível salvar o cardápio.")
    } finally { setSalvando(false) }
  }

  const limiteFim = tipo === "DIA" ? dataInicio : undefined
  return <VStack gap={4}>
    <VStack gap={0}><Heading level={1}>{id ? (estaPublicado ? "Cardápio publicado" : "Editar cardápio") : "Novo cardápio"}</Heading><Text type="supporting">{estaPublicado ? "Despublique o cardápio para alterar período ou produtos." : "Salve como rascunho e publique quando estiver pronto."}</Text></VStack>
    {estaPublicado ? (
      <Banner
        status="info"
        title="Este cardápio está publicado"
        description="Para editar os dados ou produtos, despublique primeiro. Etiquetas e ficha da semana continuam disponíveis."
        collapsible={false}
        endContent={<Button label="Despublicar" variant="secondary" isLoading={alternandoPublicacao} onClick={() => void alternarPublicacao()} />}
      />
    ) : null}
    {erro ? <Banner status="error" title="Revise o cardápio" description={erro} collapsible={false} /> : null}
    <AbasDeFormulario
      abas={[{ id: "periodo", label: "Período e publicação" }, { id: "produtos", label: "Produtos disponíveis" }]}
      ativa={abaAtiva}
      aoMudar={setAbaAtiva}
    >
      {abaAtiva === "periodo" ? <Card><VStack gap={3}>
        <Heading level={2}>Período e publicação</Heading>
        <TextInput label="Nome do cardápio" value={titulo} onChange={setTitulo} isRequired />
        <HStack gap={3} wrap="wrap">
          <Selector label="Formato" value={tipo} onChange={(valor) => { const proximo = (valor ?? "SEMANA") as TipoCardapio; setTipo(proximo); if (proximo === "DIA") setDataFim(dataInicio) }} options={[{ value: "DIA", label: "Um dia" }, { value: "SEMANA", label: "Semana" }, { value: "ENCOMENDA", label: "Encomendas" }]} />
          <DateInput label="Início" value={dataInicio as DataAstryx} min={hoje as DataAstryx} onChange={(valor) => { if (valor) { setDataInicio(valor); if (tipo === "DIA") setDataFim(valor) } }} presentation="adaptive-bottom-sheet" />
          <DateInput label="Fim" value={dataFim as DataAstryx} min={dataInicio as DataAstryx} max={limiteFim as DataAstryx | undefined} onChange={(valor) => valor && setDataFim(valor)} presentation="adaptive-bottom-sheet" />
        </HStack>
        <HStack gap={3} wrap="wrap">
          <DateInput label="Data do prazo próprio (opcional)" value={(corteEm ? corteEm.slice(0, 10) : "") as DataAstryx} min={hoje as DataAstryx} onChange={(valor) => setCorteEm(valor ? `${valor}T${corteEm.slice(11, 16) || "18:00"}` : "")} presentation="adaptive-bottom-sheet" />
          <TextInput label="Horário do prazo" description="No fuso do negócio, formato HH:MM." value={corteEm.slice(11, 16)} onChange={(valor) => setCorteEm(corteEm ? `${corteEm.slice(0, 10)}T${valor}` : `${dataInicio}T${valor}`)} />
        </HStack>
        {tipo === "ENCOMENDA" ? <TextInput label="Sinal da encomenda (%)" description="Deixe vazio para usar o padrão do negócio. Use 0 para dispensar sinal." value={sinal} onChange={setSinal} /> : null}
        <TextArea label="Observação do cardápio (opcional)" description="Nota interna sobre este cardápio." value={mensagemTopo} onChange={setMensagemTopo} maxLength={500} />
      </VStack></Card> : null}
      {abaAtiva === "produtos" ? <Card><VStack gap={3}>
        <HStack gap={3} vAlign="center" wrap="wrap"><Heading level={2}>Produtos disponíveis</Heading><Button label="Adicionar produto" variant="secondary" onClick={() => setItens((atuais) => [...atuais, { produtoId: produtos[0]?.id ?? "", data: null, precoCentavos: null, limiteQuantidade: null }])} isDisabled={!produtos.length} /></HStack>
        {!produtos.length ? <Text>Cadastre e ative ao menos um produto antes de montar o cardápio.</Text> : null}
        {itens.map((item, indice) => {
          const produto = produtos.find((linha) => linha.id === item.produtoId)
          return <Card key={`${indice}:${item.produtoId}`} variant="muted"><VStack gap={3}>
            <HStack gap={3} wrap="wrap" vAlign="end">
              <AutocompleteDeReferencia label="Produto" value={item.produtoId} onChange={(valor) => atualizarItem(indice, { produtoId: valor ?? "" })} options={produtos.map((p) => ({ value: p.id, label: `${p.nome} · ${formatarMoeda(p.precoVendaCentavos)}` }))} />
              <Selector label="Disponível em" value={item.data ?? "*"} onChange={(valor) => atualizarItem(indice, { data: !valor || valor === "*" ? null : valor })} options={opcoesData} />
              <CheckboxInput label="Usar preço do produto" value={item.precoCentavos === null} onChange={(valor) => atualizarItem(indice, { precoCentavos: valor ? null : produto?.precoVendaCentavos ?? 0 })} />
              {item.precoCentavos !== null ? <CampoMoeda label="Preço neste cardápio" value={item.precoCentavos} onChange={(valor) => atualizarItem(indice, { precoCentavos: valor })} /> : null}
              <CheckboxInput label="Sem limite do cardápio" value={item.limiteQuantidade === null} onChange={(valor) => atualizarItem(indice, { limiteQuantidade: valor ? null : 1 })} />
              {item.limiteQuantidade !== null ? <NumberInput label="Limite de unidades" isIntegerOnly value={item.limiteQuantidade} onChange={(valor) => atualizarItem(indice, { limiteQuantidade: valor })} status={item.limiteQuantidade < 1 || item.limiteQuantidade > 9999 ? { type: "error", message: "Informe um número inteiro entre 1 e 9.999." } : undefined} /> : null}
              <Button label="Remover" variant="ghost" onClick={() => setItens((atuais) => atuais.filter((_, i) => i !== indice))} />
            </HStack>
            {produto?.capacidadeDiaria !== null && produto?.capacidadeDiaria !== undefined ? <Text type="supporting">Capacidade de produção cadastrada: {produto.capacidadeDiaria} por dia.</Text> : null}
            <Text type="supporting">{produto?.nutricao ? `${produto.nutricao.estado === "COMPLETO" ? "Completo" : produto.nutricao.estado === "DESATUALIZADO" ? "Desatualizado" : "Incompleto"} · ${produto.nutricao.resumo}` : "Sem cálculo nutricional."}</Text>
          </VStack></Card>
        })}
        {itens.length === 0 ? <Text type="supporting">Um rascunho pode ficar sem itens. Para publicar, adicione ao menos um produto.</Text> : null}
      </VStack></Card> : null}
    </AbasDeFormulario>
    <HStack gap={3} wrap="wrap">
      {!estaPublicado ? <Button label="Salvar rascunho" variant="primary" isLoading={salvando} onClick={salvar} /> : null}
      {id ? <Button label={estaPublicado ? "Despublicar" : "Publicar"} variant={estaPublicado ? "primary" : "secondary"} isLoading={alternandoPublicacao} onClick={() => void alternarPublicacao()} /> : null}
      <Button label={estaPublicado ? "Voltar" : "Cancelar"} variant="ghost" onClick={() => router.push("/cardapios")} />
      {id ? <Button label="Baixar etiquetas" variant="secondary" onClick={() => void consultar<{ prontas: unknown[]; puladas: Array<{ nome: string }> }>(`/api/v1/cardapios/${id}/etiquetas`).then((resumo) => { setPuladas(resumo.puladas.map((item) => item.nome)); if (resumo.prontas.length) window.open(`/api/v1/cardapios/${id}/etiquetas-pdf`, "_blank", "noopener") }).catch((falha: unknown) => setErro(falha instanceof Error ? falha.message : "Não foi possível baixar as etiquetas."))} /> : null}
      {id ? <Button label="Ficha da semana" variant="secondary" onClick={() => window.open(`/api/v1/cardapios/${id}/ficha-semana-pdf`, "_blank", "noopener")} /> : null}
    </HStack>
    {puladas.length ? <Text>Etiquetas puladas, ainda não prontas: {puladas.join(", ")}.</Text> : null}
  </VStack>
}
