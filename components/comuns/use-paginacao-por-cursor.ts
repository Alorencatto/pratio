"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
  obterCursorDaPagina,
  obterCursorAnterior,
  registrarCursorDaPagina,
  resetarConsulta,
  type CursoresPorPagina,
} from "@/lib/domain/paginacao"

export type PaginaComCursor<T> = { itens: T[]; proximoCursor: string | null }

type OpcoesPaginacao<T> = {
  inicial: PaginaComCursor<T>
  filtrosChave: string
  limite: number
  montarUrl: (cursor: string | null, limite: number) => string
}

export function usePaginacaoPorCursor<T>({
  inicial,
  filtrosChave,
  limite,
  montarUrl,
}: OpcoesPaginacao<T>) {
  const [itens, setItens] = useState(inicial.itens)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [temProxima, setTemProxima] = useState(inicial.proximoCursor !== null)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const cursores = useRef<CursoresPorPagina>(
    inicial.proximoCursor === null
      ? resetarConsulta()
      : registrarCursorDaPagina(resetarConsulta(), 2, inicial.proximoCursor),
  )
  const filtrosAtuais = useRef(filtrosChave)
  const requisicao = useRef(0)

  const consultar = useCallback(async (pagina: number, cursor: string | null) => {
    const idRequisicao = ++requisicao.current
    setCarregando(true)
    setErro(null)
    try {
      const resposta = await fetch(montarUrl(cursor, limite))
      if (!resposta.ok) throw new Error("Não foi possível carregar esta página.")
      const dados = (await resposta.json()) as PaginaComCursor<T>
      if (idRequisicao !== requisicao.current) return
      setItens(dados.itens)
      setPaginaAtual(pagina)
      setTemProxima(dados.proximoCursor !== null)
      if (dados.proximoCursor !== null) {
        cursores.current = registrarCursorDaPagina(cursores.current, pagina + 1, dados.proximoCursor)
      }
    } catch (causa) {
      if (idRequisicao !== requisicao.current) return
      setErro(causa instanceof Error ? causa.message : "Ocorreu um erro ao carregar esta página.")
    } finally {
      if (idRequisicao === requisicao.current) setCarregando(false)
    }
  }, [limite, montarUrl])

  useEffect(() => {
    if (filtrosAtuais.current === filtrosChave) return
    filtrosAtuais.current = filtrosChave
    cursores.current = resetarConsulta(cursores.current)
    setPaginaAtual(1)
    setItens([])
    setTemProxima(false)
    setErro(null)
    consultar(1, null)
  }, [filtrosChave, consultar])

  const irParaPagina = useCallback((pagina: number) => {
    if (pagina === paginaAtual + 1) {
      const cursor = cursores.current[pagina]
      if (cursor !== null && cursor !== undefined) void consultar(pagina, cursor)
      return
    }
    if (pagina === paginaAtual - 1) {
      const cursor = obterCursorAnterior(cursores.current, paginaAtual)
      if (cursor !== undefined) void consultar(pagina, cursor)
    }
  }, [consultar, paginaAtual])

  const recarregar = useCallback(() => {
    const cursor = obterCursorDaPagina(cursores.current, paginaAtual)
    if (cursor !== undefined) void consultar(paginaAtual, cursor)
  }, [consultar, paginaAtual])

  return {
    itens,
    paginaAtual,
    temAnterior: paginaAtual > 1,
    temProxima,
    carregando,
    erro,
    irParaPagina,
    recarregar,
  }
}
