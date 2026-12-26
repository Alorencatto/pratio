"use client"

import Link from "next/link"
import { useRef, useState } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { consultar, postar } from "@/lib/http/cliente"

import { formatarDataCurta, formatarPrecoEmReais } from "./formatacao"
import { ListaLigacoes } from "./lista-ligacoes"
import { TabelaComparativo } from "./tabela-comparativo"
import type { ComparativoData, LigacoesData } from "./tipos"

const CLASSE_SELECT =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:min-w-52"

type HistoricoData = {
  produto: { nome: string; fonte: { nome: string } }
  itens: { id: string; precoCentavos: number; coletadoEm: string }[]
}

export type ListaDoPainel = { id: string; titulo: string; versao: number }

export function PainelCompras({
  comparativoInicial,
  ligacoesIniciais,
  listasIniciais,
}: {
  comparativoInicial: ComparativoData
  ligacoesIniciais: LigacoesData
  listasIniciais: ListaDoPainel[]
}) {
  const [aba, setAba] = useState("comparativo")
  const [busca, setBusca] = useState("")
  const [marca, setMarca] = useState("")
  const [listaId, setListaId] = useState("")
  const [economia, setEconomia] = useState(false)
  const [comparativo, setComparativo] = useState(comparativoInicial)
  const [ligacoes, setLigacoes] = useState(ligacoesIniciais)
  const [historico, setHistorico] = useState<HistoricoData | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const seqComparativoRef = useRef(0)
  const selecaoAtiva = Boolean(busca.trim() || listaId)
  const temFiltroComparativo = Boolean(busca.trim() || marca.trim() || listaId)
  const fontesComFalha = comparativo.fontes.filter((fonte) => fonte.ultimoErro)

  function montarParametrosComparativo(
    proximaBusca = busca,
    soEconomia = economia,
    proximaLista = listaId,
    proximaMarca = marca,
  ) {
    const params = new URLSearchParams()
    if (proximaBusca.trim()) params.set("busca", proximaBusca.trim())
    if (proximaMarca.trim()) params.set("marca", proximaMarca.trim())
    if (proximaLista) params.set("listaId", proximaLista)
    if (soEconomia) params.set("economia", "true")
    return params
  }

  async function recarregarComparativo(
    proximaBusca = busca,
    soEconomia = economia,
    proximaLista = listaId,
    proximaMarca = marca,
  ) {
    const seq = ++seqComparativoRef.current
    const params = montarParametrosComparativo(proximaBusca, soEconomia, proximaLista, proximaMarca)
    const novoComparativo = await consultar<ComparativoData>(`/api/v1/compras/comparativo?${params}`)
    if (seq === seqComparativoRef.current) setComparativo(novoComparativo)
  }

  async function recarregar(
    proximaBusca = busca,
    soEconomia = economia,
    proximaLista = listaId,
    proximaMarca = marca,
  ) {
    const seq = ++seqComparativoRef.current
    const params = montarParametrosComparativo(proximaBusca, soEconomia, proximaLista, proximaMarca)
    const ligacoesParams = new URLSearchParams()
    if (proximaBusca.trim()) ligacoesParams.set("busca", proximaBusca.trim())
    if (proximaLista) ligacoesParams.set("listaId", proximaLista)
    const [novoComparativo, novasLigacoes] = await Promise.all([
      consultar<ComparativoData>(`/api/v1/compras/comparativo?${params}`),
      consultar<LigacoesData>(`/api/v1/compras/ligacoes?${ligacoesParams}`),
    ])
    if (seq === seqComparativoRef.current) {
      setComparativo(novoComparativo)
      setLigacoes(novasLigacoes)
    }
  }

  async function atualizarPrecos() {
    setCarregando(true)
    setAviso(null)
    try {
      await postar(
        "/api/v1/compras/atualizar",
        selecaoAtiva ? { alimento: busca.trim() || undefined, listaId: listaId || undefined } : undefined,
      )
      await recarregar()
      setAviso(
        selecaoAtiva
          ? "Coleta da seleção atualizada. Os custos dos insumos permanecem iguais."
          : "Coleta atualizada. Os custos dos insumos permanecem iguais.",
      )
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível atualizar os preços.")
    } finally {
      setCarregando(false)
    }
  }

  async function abrirHistorico(produtoId: string) {
    const dados = await consultar<HistoricoData>(`/api/v1/compras/historico?produtoId=${produtoId}`)
    setHistorico(dados)
    setAba("historico")
  }

  return (
    <div className="compras-monitor flex flex-col gap-5 p-4 md:p-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="flex max-w-2xl flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Compras</h1>
          <p className="text-sm text-muted-foreground">
            Preços públicos de Salto/SP. O custo cadastrado do insumo permanece o mesmo.
          </p>
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {comparativo.fontes.map((fonte) => (
              <span key={fonte.id}>
                {fonte.ultimaColetaOkEm
                  ? `${fonte.nome}: ${formatarDataCurta(fonte.ultimaColetaOkEm)}`
                  : `${fonte.nome}: sem coleta`}
              </span>
            ))}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/compras/pesquisa" className={buttonVariants()}>Nova pesquisa</Link>
          <Link href="/compras/configuracao" className={buttonVariants({ variant: "outline" })}>Configurar pesquisa</Link>
          <Button variant="outline" onClick={atualizarPrecos} disabled={carregando}>
            {carregando ? "Atualizando…" : selecaoAtiva ? "Atualizar seleção" : "Atualizar preços"}
          </Button>
        </div>
      </header>

      {fontesComFalha.length ? (
        <Alert>
          <AlertTitle>Coleta incompleta</AlertTitle>
          <AlertDescription className="flex flex-col gap-1">
            {fontesComFalha.map((fonte) => (
              <span key={fonte.id}>
                {fonte.nome}: {fonte.ultimoErro}
              </span>
            ))}
          </AlertDescription>
        </Alert>
      ) : null}

      {aviso ? (
        <Alert>
          <AlertDescription>{aviso}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 md:flex-row md:flex-wrap md:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1 md:max-w-64">
          <Label htmlFor="busca-compras">Alimento</Label>
          <Input
            id="busca-compras"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            onBlur={() => void recarregar()}
            onKeyDown={(e) => {
              if (e.key === "Enter") void recarregar()
            }}
          />
        </div>
        {aba === "comparativo" ? (
          <div className="flex min-w-0 flex-1 flex-col gap-1 md:max-w-64">
            <Label htmlFor="marca-compras">Marca</Label>
            <Input
              id="marca-compras"
              placeholder="Todas as marcas"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              onBlur={() => void recarregarComparativo()}
              onKeyDown={(e) => {
                if (e.key === "Enter") void recarregarComparativo()
              }}
            />
          </div>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col gap-1 md:max-w-72">
          <Label htmlFor="lista-compras">Lista de compras</Label>
          <select
            id="lista-compras"
            className={CLASSE_SELECT}
            value={listaId}
            onChange={(e) => {
              const proxima = e.target.value
              setListaId(proxima)
              void recarregar(busca, economia, proxima, marca)
            }}
          >
            <option value="">Todos os insumos</option>
            {listasIniciais.map((lista) => (
              <option key={lista.id} value={lista.id}>
                {lista.titulo} · v{lista.versao}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Tabs value={aba} onValueChange={(valor) => setAba(String(valor))}>
        <TabsList>
          <TabsTrigger value="comparativo">Comparativo</TabsTrigger>
          <TabsTrigger value="ligacoes">Ligações</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="comparativo" className="flex flex-col gap-3">
          <Button
            className="self-start"
            variant={economia ? "default" : "outline"}
            onClick={() => {
              const proximo = !economia
              setEconomia(proximo)
              void recarregarComparativo(busca, proximo, listaId, marca)
            }}
          >
            Onde economizo mais
          </Button>
          <TabelaComparativo
            dados={comparativo}
            temFiltro={temFiltroComparativo}
            onHistorico={(id) => void abrirHistorico(id)}
          />
          {comparativo.proximoCursor ? (
            <Button
              variant="outline"
              onClick={async () => {
                const params = montarParametrosComparativo(busca, economia, listaId, marca)
                params.set("cursor", comparativo.proximoCursor!)
                const seq = ++seqComparativoRef.current
                const proximaPagina = await consultar<ComparativoData>(`/api/v1/compras/comparativo?${params}`)
                if (seq === seqComparativoRef.current) setComparativo(proximaPagina)
              }}
            >
              Próxima página
            </Button>
          ) : null}
        </TabsContent>

        <TabsContent value="ligacoes">
          <ListaLigacoes inicial={ligacoes} onAtualizado={() => recarregar()} />
        </TabsContent>

        <TabsContent value="historico">
          {historico ? (
            <div className="flex flex-col gap-3">
              <p className="font-medium">
                {historico.produto.nome}
                <span className="font-normal text-muted-foreground"> · {historico.produto.fonte.nome}</span>
              </p>
              {historico.itens.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead className="text-right">Preço</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historico.itens.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{formatarDataCurta(item.coletadoEm)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatarPrecoEmReais(item.precoCentavos)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-muted-foreground">Ainda não há coletas gravadas para este produto.</p>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground">Abra o histórico a partir de um produto no comparativo.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
