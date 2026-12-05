"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  obterCursorDaPagina,
  obterCursorAnterior,
  registrarCursorDaPagina,
  resetarConsulta,
  type CursoresPorPagina,
} from "@/lib/domain/paginacao"

export type PaginaComCursor<T> = { itens: T[]; proximoCursor: string | null; total?: number }

type OpcoesPaginacao<T> = {
  inicial: PaginaComCursor<T>
  filtrosChave: string
  filtrosIniciais?: string
  limite: number
  montarUrl: (cursor: string | null, limite: number) => string
}

export function usePaginacaoPorCursor<T>({
  inicial,
  filtrosChave,
  filtrosIniciais = filtrosChave,
  limite,
  montarUrl,
}: OpcoesPaginacao<T>) {
  const [itens, setItens] = useState(inicial.itens)
  const [total, setTotal] = useState(inicial.total)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [temProxima, setTemProxima] = useState(inicial.proximoCursor !== null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const cursores = useRef<CursoresPorPagina>(
    inicial.proximoCursor === null
      ? resetarConsulta()
      : registrarCursorDaPagina(resetarConsulta(), 2, inicial.proximoCursor),
  )
  const [filtrosDosDados, setFiltrosDosDados] = useState(filtrosIniciais)
  const [filtrosSolicitados, setFiltrosSolicitados] = useState(filtrosIniciais)
  const requisicao = useRef(0)

  const consultar = useCallback(async (pagina: number, cursor: string | null, chaveDaConsulta: string) => {
    setFiltrosSolicitados(chaveDaConsulta)
    if (chaveDaConsulta !== filtrosDosDados) {
      setPaginaAtual(1)
      setItens([])
      setTotal(undefined)
      setTemProxima(false)
    }
    const idRequisicao = ++requisicao.current
    setCarregando(true)
    setErro(null)
    try {
      const resposta = await fetch(montarUrl(cursor, limite))
      if (!resposta.ok) throw new Error("Não foi possível carregar esta página.")
      const dados = (await resposta.json()) as PaginaComCursor<T>
      if (idRequisicao !== requisicao.current) return
      setItens(dados.itens)
      setTotal(dados.total)
      setFiltrosDosDados(chaveDaConsulta)
      setPaginaAtual(pagina)
      setTemProxima(dados.proximoCursor !== null)
      if (dados.proximoCursor !== null) {
        cursores.current = registrarCursorDaPagina(cursores.current, pagina + 1, dados.proximoCursor)
      }
    } catch (causa) {
      if (idRequisicao !== requisicao.current) return
      setItens([])
      setTotal(undefined)
      setTemProxima(false)
      setFiltrosDosDados(chaveDaConsulta)
      setErro(causa instanceof Error ? causa.message : "Ocorreu um erro ao carregar esta página.")
    } finally {
      if (idRequisicao === requisicao.current) setCarregando(false)
    }
  }, [filtrosDosDados, limite, montarUrl])

  useEffect(() => {
    if (filtrosSolicitados === filtrosChave) return
    cursores.current = resetarConsulta(cursores.current)
    queueMicrotask(() => {
      void consultar(1, null, filtrosChave)
    })
  }, [filtrosChave, filtrosSolicitados, consultar])

  const irParaPagina = useCallback((pagina: number) => {
    if (pagina === paginaAtual + 1) {
      const cursor = cursores.current[pagina]
      if (cursor !== null && cursor !== undefined) void consultar(pagina, cursor, filtrosChave)
      return
    }
    if (pagina === paginaAtual - 1) {
      const cursor = obterCursorAnterior(cursores.current, paginaAtual)
      if (cursor !== undefined) void consultar(pagina, cursor, filtrosChave)
    }
  }, [consultar, filtrosChave, paginaAtual])

  const recarregar = useCallback(() => {
    const cursor = obterCursorDaPagina(cursores.current, paginaAtual)
    if (cursor !== undefined) void consultar(paginaAtual, cursor, filtrosChave)
  }, [consultar, filtrosChave, paginaAtual])

  const filtrosPendentes = filtrosDosDados !== filtrosChave
  const paginaVisivel = filtrosPendentes ? 1 : paginaAtual

  return {
    itens: filtrosPendentes ? [] : itens,
    total: filtrosPendentes ? undefined : total,
    paginaAtual: paginaVisivel,
    temAnterior: paginaVisivel > 1,
    temProxima: filtrosPendentes ? false : temProxima,
    carregando: filtrosPendentes || carregando,
    erro: filtrosPendentes ? null : erro,
    irParaPagina,
    recarregar,
  }
}
