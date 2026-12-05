import { act, useEffect, useLayoutEffect } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createRequire } from "node:module"
import { usePaginacaoPorCursor, type PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"

type Estado = ReturnType<typeof usePaginacaoPorCursor<string>>

let estado: Estado
let raiz: Root
let container: HTMLElement
let restaurarDom: (() => void) | undefined
let layouts: Array<{ filtrosChave: string; itens: string[] }> = []
const { parseHTML } = createRequire(import.meta.url)("../../node_modules/.pnpm/linkedom@0.18.15/node_modules/linkedom") as {
  parseHTML: (html: string) => { window: Window; document: Document }
}

function TelaDeTeste({ filtrosChave }: { filtrosChave: string }) {
  const paginacao = usePaginacaoPorCursor({
    inicial: { itens: ["inicial"], proximoCursor: "cursor-inicial" },
    filtrosChave,
    limite: 10,
    montarUrl: (cursor, limite) => `/api/lista?cursor=${cursor ?? ""}&limite=${limite}&filtro=${filtrosChave}`,
  })
  useEffect(() => {
    estado = paginacao
  }, [paginacao])
  useLayoutEffect(() => {
    layouts.push({ filtrosChave, itens: paginacao.itens })
  }, [filtrosChave, paginacao.itens])
  return <output>{JSON.stringify({ itens: paginacao.itens, paginaAtual: paginacao.paginaAtual, temProxima: paginacao.temProxima, carregando: paginacao.carregando, erro: paginacao.erro })}</output>
}

function adiavel<T>() {
  let resolver!: (valor: T) => void
  const promessa = new Promise<T>((resolve) => { resolver = resolve })
  return { promessa, resolver }
}

function resposta<T>(pagina: PaginaComCursor<T>, ok = true): Response {
  return { ok, json: async () => pagina } as Response
}

function estadoVisivel() {
  return JSON.parse(container.querySelector("output")?.textContent ?? "{}") as {
    itens: string[]
    paginaAtual: number
    temProxima: boolean
    carregando: boolean
    erro: string | null
  }
}

beforeEach(() => {
  layouts = []
  const dom = parseHTML("<html><body><main></main></body></html>")
  const anteriores = {
    window: globalThis.window,
    document: globalThis.document,
    IS_REACT_ACT_ENVIRONMENT: Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT"),
  }
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.document,

  })
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true)
  restaurarDom = () => {
    Object.assign(globalThis, anteriores)
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", anteriores.IS_REACT_ACT_ENVIRONMENT)
  }
  container = dom.document.querySelector("main") as HTMLElement
  raiz = createRoot(container)
})

afterEach(async () => {
  if (raiz) await act(async () => raiz.unmount())
  restaurarDom?.()
  vi.unstubAllGlobals()
})

describe("usePaginacaoPorCursor", () => {
  it("limpa os resultados imediatamente ao mudar filtros e não restaura dados antigos em erro", async () => {
    const pendente = adiavel<Response>()
    await act(async () => raiz.render(<TelaDeTeste filtrosChave="antigo" />))
    layouts = []
    vi.stubGlobal("fetch", vi.fn(() => pendente.promessa))
    await act(async () => raiz.render(<TelaDeTeste filtrosChave="novo" />))
    expect(layouts.find((snapshot) => snapshot.filtrosChave === "novo")?.itens).toEqual([])
    expect(estadoVisivel()).toMatchObject({ itens: [], paginaAtual: 1, temProxima: false, carregando: true })

    await act(async () => pendente.resolver(resposta({ itens: [], proximoCursor: null }, false)))
    expect(estadoVisivel()).toMatchObject({ itens: [], temProxima: false, carregando: false, erro: "Não foi possível carregar esta página." })
  })

  it("navega adiante e retorna usando os cursores das páginas", async () => {
    const urls: string[] = []
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      urls.push(url)
      return resposta(url.includes("cursor=cursor-inicial")
        ? { itens: ["segunda"], proximoCursor: "cursor-segunda", total: 3 }
        : { itens: ["primeira"], proximoCursor: "cursor-inicial", total: 3 })
    }))
    await act(async () => raiz.render(<TelaDeTeste filtrosChave="todos" />))
    await act(async () => estado.irParaPagina(2))
    expect(estadoVisivel()).toMatchObject({ itens: ["segunda"], paginaAtual: 2, temProxima: true })
    expect(estado.total).toBe(3)
    await act(async () => estado.irParaPagina(1))
    expect(estadoVisivel()).toMatchObject({ itens: ["primeira"], paginaAtual: 1 })
    expect(estado.total).toBe(3)
    expect(urls).toEqual([
      "/api/lista?cursor=cursor-inicial&limite=10&filtro=todos",
      "/api/lista?cursor=&limite=10&filtro=todos",
    ])
  })

  it("descarta a resposta tardia da consulta anterior", async () => {
    const antiga = adiavel<Response>()
    vi.stubGlobal("fetch", vi.fn((url: string) => url.includes("filtro=antigo")
      ? antiga.promessa
      : Promise.resolve(resposta({ itens: ["novo"], proximoCursor: null }))))
    await act(async () => raiz.render(<TelaDeTeste filtrosChave="inicial" />))
    await act(async () => raiz.render(<TelaDeTeste filtrosChave="antigo" />))
    await act(async () => raiz.render(<TelaDeTeste filtrosChave="novo" />))
    expect(estadoVisivel()).toMatchObject({ itens: ["novo"], paginaAtual: 1, carregando: false })

    await act(async () => antiga.resolver(resposta({ itens: ["obsoleto"], proximoCursor: "mais" })))
    expect(estadoVisivel()).toMatchObject({ itens: ["novo"], temProxima: false })
  })
})
