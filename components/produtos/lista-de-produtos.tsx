"use client"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useRef, useState } from "react"
import { consultar, postar } from "@/lib/http/cliente"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { useMediaQuery } from "@astryxdesign/core/hooks"

interface Produto { id: string; nome: string; categoria: { nome: string } | null; precoVendaCentavos: number; custoTotalCentavos: number | null; margemAlvoPercent: number | null; margemRealPercent: number | null; ativo: boolean }
type Linha = Produto & Record<string, unknown>
export function ListaDeProdutos({ itens, podeEditar, verCusto }: { itens: Produto[]; podeEditar: boolean; verCusto: boolean }) {
  const [linhas, setLinhas] = useState(itens)
  const [busca, setBusca] = useState("")
  const [ativo, setAtivo] = useState("true")
  const [erro, setErro] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const primeira = useRef(true)
  const isMobile = useMediaQuery("(max-width: 768px)", false)
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return }
    const timer = setTimeout(async () => {
      try { const q = new URLSearchParams({ ativo, limite: "50" }); if (busca.trim()) q.set("busca", busca.trim()); const pagina = await consultar<{ itens: Produto[] }>(`/api/v1/produtos?${q}`); setLinhas(pagina.itens); setErro(false) }
      catch { setErro(true) }
    }, 300)
    return () => clearTimeout(timer)
  }, [busca, ativo, tentativa])
  const colunas: TableColumn<Linha>[] = [
    { key: "nome", header: "Nome", renderCell: (p) => podeEditar ? <Link href={`/produtos/${p.id}`}>{p.nome}</Link> : p.nome },
    { key: "categoria", header: "Categoria", renderCell: (p) => p.categoria?.nome ?? "—" },
    { key: "preco", header: "Preço", renderCell: (p) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.precoVendaCentavos / 100) },
    ...(verCusto ? [
      { key: "custo", header: "Custo", renderCell: (p: Linha) => p.custoTotalCentavos === null ? "—" : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(p.custoTotalCentavos / 100) },
      { key: "margem", header: "Margem real", renderCell: (p: Linha) => { const margem = p.margemRealPercent ?? 0; const variant = margem < 0 ? "error" : margem < (p.margemAlvoPercent ?? 40) / 2 ? "warning" : "success"; return <HStack gap={2} vAlign="center"><StatusDot variant={variant} label={margem < 0 ? "Negativa" : variant === "warning" ? "Atenção" : "OK"} /><Text>{margem.toFixed(1)}%</Text></HStack> } },
    ] : []),
    { key: "situacao", header: "Situação", renderCell: (p) => p.ativo ? "Ativo" : "Inativo" },
    ...(podeEditar ? [{ key: "duplicar", header: "Ações", renderCell: (p: Linha) => <Button label="Duplicar" variant="secondary" size="sm" onClick={async () => { try { await postar(`/api/v1/produtos/${p.id}/duplicar`); setTentativa((v) => v + 1) } catch { setErro(true) } }} /> }] : []),
  ]
  const formatarDinheiro = (centavos: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)

  return <Layout contentWidth={1120} header={<LayoutHeader hasDivider><HStack gap={3} vAlign="center"><Heading level={1}>Produtos</Heading><HStack gap={2} hAlign="end">{podeEditar ? <Button label="Novo produto" variant="primary" href="/produtos/novo" /> : null}</HStack></HStack></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    <HStack gap={3} wrap="wrap" vAlign="end"><TextInput label="Buscar produto" isLabelHidden placeholder="Buscar pelo nome" startIcon="search" value={busca} onChange={setBusca} /><Selector label="Situação" value={ativo} onChange={(v) => setAtivo(v ?? "true")} options={[{ value: "true", label: "Ativos" }, { value: "false", label: "Inativos" }, { value: "todos", label: "Todos" }]} /></HStack>
    {erro ? <Banner status="error" title="Não foi possível carregar os produtos" description="Verifique a conexão e tente novamente." collapsible={false} endContent={<Button label="Tentar de novo" variant="secondary" onClick={() => setTentativa((v) => v + 1)} />} /> : null}
    {linhas.length ? (
      isMobile ? (
        <VStack gap={2}>
          {linhas.map((p) => (
            <CartaoDeLista
              key={p.id}
              titulo={p.nome}
              subtitulo={p.categoria?.nome}
              valor={formatarDinheiro(p.precoVendaCentavos)}
              status={p.ativo ? undefined : { variant: "neutral", label: "Inativo" }}
              href={podeEditar ? `/produtos/${p.id}` : undefined}
              acoes={podeEditar ? [
                { id: "duplicar", label: "Duplicar", onClick: async () => { try { await postar(`/api/v1/produtos/${p.id}/duplicar`); setTentativa((v) => v + 1) } catch { setErro(true) } } }
              ] : undefined}
            />
          ))}
        </VStack>
      ) : (
        <Table data={linhas as Linha[]} columns={colunas} idKey="id" hasHover />
      )
    ) : <EmptyState title="Nenhum produto cadastrado" description="Cadastre um produto para simular o preço de venda." actions={podeEditar ? <Button label="Cadastrar produto" variant="primary" href="/produtos/novo" /> : undefined} />}
  </VStack></LayoutContent>} />
}
