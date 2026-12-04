"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Selector } from "@astryxdesign/core/Selector"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"
import { useFiltrosDaUrl } from "@/components/comuns/use-filtros-da-url"
import { usePaginacaoPorCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { aplicarParcial, consultar, postar } from "@/lib/http/cliente"

type Papel = "DONO" | "GERENTE" | "COZINHA" | "ATENDENTE" | "ENTREGADOR"
type Membro = { id: string; nome: string; email: string; papel: Papel; criadoEm: string | Date }
type Convite = { id: string; email: string; papel: Papel; expiraEm: string | Date; criadoEm: string | Date }
type DadosEquipe = { membros: Membro[]; proximoCursorMembros: string | null; convites: Convite[] }

const opcoesDePapel = [
  { value: "DONO", label: "Dono" },
  { value: "GERENTE", label: "Gerente" },
  { value: "COZINHA", label: "Cozinha" },
  { value: "ATENDENTE", label: "Atendente" },
  { value: "ENTREGADOR", label: "Entregador" },
]
const rotulos: Record<Papel, string> = { DONO: "Dono", GERENTE: "Gerente", COZINHA: "Cozinha", ATENDENTE: "Atendente", ENTREGADOR: "Entregador" }
const descricaoDoPapel: Record<Papel, string> = {
  DONO: "Acesso total, configurações e equipe",
  GERENTE: "Opera o negócio e vê custos",
  COZINHA: "Produção, pedidos e estoque",
  ATENDENTE: "Pedidos, clientes e cardápios",
  ENTREGADOR: "Agenda e status de entrega",
}

function dataLocal(data: string | Date) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(new Date(data))
}

export function PainelDaEquipe({ inicial }: { inicial: DadosEquipe }) {
  const [dados, setDados] = useState(inicial)
  const [email, setEmail] = useState("")
  const [papel, setPapel] = useState("COZINHA")
  const [link, setLink] = useState("")
  const [erro, setErro] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [salvando, setSalvando] = useState(false)
  const filtros = useFiltrosDaUrl()
  const papelFiltro = filtros.obter("papel") ?? "todos"
  const chave = `${filtros.busca.trim()}|${papelFiltro}`
  const montarUrl = (cursor: string | null, limite: number) => {
    const parametros = new URLSearchParams({ limite: String(limite), papel: papelFiltro })
    if (filtros.busca.trim()) parametros.set("busca", filtros.busca.trim())
    if (cursor) parametros.set("cursor", cursor)
    return `/api/v1/equipe?${parametros}`
  }
  const paginacao = usePaginacaoPorCursor({ inicial: { itens: inicial.membros, proximoCursor: inicial.proximoCursorMembros }, filtrosChave: chave, limite: 50, montarUrl })

  async function recarregar() {
    const parametros = new URLSearchParams({ limite: "50", papel: papelFiltro })
    if (filtros.busca.trim()) parametros.set("busca", filtros.busca.trim())
    const atualizado = await consultar<DadosEquipe>(`/api/v1/equipe?${parametros}`)
    setDados(atualizado)
    paginacao.recarregar()
  }

  async function convidar() {
    setErro(""); setMensagem(""); setLink(""); setSalvando(true)
    try {
      const resposta = await postar<{ link: string }>("/api/v1/equipe/convites", { email, papel })
      setLink(resposta.link); setEmail(""); await recarregar(); setMensagem("Convite criado. Compartilhe o link com a pessoa.")
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível criar o convite.") }
    finally { setSalvando(false) }
  }

  async function alterar(membro: Membro, novoPapel: string) {
    setErro("")
    try { await aplicarParcial(`/api/v1/equipe/${membro.id}`, { papel: novoPapel }); await recarregar() }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível alterar o papel.") }
  }

  async function remover(membro: Membro) {
    setErro("")
    try { await aplicarParcial(`/api/v1/equipe/${membro.id}`, { ativo: false }); await recarregar() }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível remover o membro.") }
  }

  const colunas: TableColumn<Membro & Record<string, unknown>>[] = [
    { key: "nome", header: "Pessoa", renderCell: (m) => <VStack gap={0}><Text weight="semibold">{m.nome}</Text><Text type="supporting" color="secondary">{m.email}</Text></VStack> },
    {
      key: "papel",
      header: "Papel",
      renderCell: (m) => (
        <VStack gap={1}>
          {m.papel === "DONO"
            ? <Text>{rotulos[m.papel]}</Text>
            : <Selector label={`Papel de ${m.nome}`} isLabelHidden value={m.papel} onChange={(v) => v && alterar(m, v)} options={opcoesDePapel} />}
          <Text type="supporting" color="secondary">{descricaoDoPapel[m.papel]}</Text>
        </VStack>
      ),
    },
    { key: "criadoEm", header: "Desde", renderCell: (m) => dataLocal(m.criadoEm) },
    {
      key: "acao",
      header: "Ação",
      renderCell: (m) => m.papel === "DONO"
        ? <Text color="secondary" type="supporting">Dono do negócio (não removível)</Text>
        : <Button label="Remover" variant="secondary" size="sm" onClick={() => remover(m)} />,
    },
  ]

  return <Layout contentWidth={1120} header={<LayoutHeader hasDivider><Heading level={1}>Equipe</Heading></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    <Text color="secondary">Convide quem ajuda no negócio. O Dono é o administrador e não pode ser removido.</Text>
    {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
    {mensagem ? <Banner status="success" title={mensagem} description={link || undefined} collapsible={false} endContent={link ? <Button label="Copiar link" variant="secondary" size="sm" onClick={() => navigator.clipboard.writeText(link)} /> : undefined} /> : null}
    <Card padding={5}><VStack gap={4}><Heading level={2}>Convidar membro</Heading><HStack gap={3} wrap="wrap" vAlign="end"><TextInput label="E-mail" value={email} onChange={setEmail} type="email" /><Selector label="Papel" value={papel} onChange={(v) => v && setPapel(v)} options={opcoesDePapel} /><Button label="Gerar link" variant="primary" onClick={convidar} isLoading={salvando} /></HStack><Text type="supporting" color="secondary">O link vale por {7} dias e só pode ser usado uma vez.</Text></VStack></Card>
    <Card padding={5}><VStack gap={4}><Heading level={2}>Membros ativos</Heading>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput label="Buscar membro" isLabelHidden placeholder="Buscar por nome ou e-mail" startIcon="search" value={filtros.busca} onChange={(valor) => filtros.alterar("busca", valor)} />
        <Selector label="Papel" value={papelFiltro} onChange={(valor) => filtros.alterar("papel", valor ?? "todos")} options={[{ value: "todos", label: "Todos os papéis" }, ...opcoesDePapel]} />
      </HStack>
      <Table data={paginacao.itens as (Membro & Record<string, unknown>)[]} columns={colunas} idKey="id" hasHover />
      <PaginacaoDeLista paginaAtual={paginacao.paginaAtual} temAnterior={paginacao.temAnterior} temProxima={paginacao.temProxima} aoMudarPagina={paginacao.irParaPagina} desabilitada={paginacao.carregando} rotulo="Páginas de membros" />
    </VStack></Card>
    {dados.convites.length ? <Card padding={5}><VStack gap={4}><Heading level={2}>Convites pendentes</Heading>{dados.convites.map((convite) => <HStack key={convite.id} gap={3} vAlign="center" wrap="wrap"><Text>{convite.email}</Text><Text color="secondary">{rotulos[convite.papel]} · expira em {dataLocal(convite.expiraEm)}</Text></HStack>)}</VStack></Card> : null}
  </VStack></LayoutContent>} />
}
