import { afterEach, describe, expect, it, vi } from "vitest"

import { enviarJson, ErroApi } from "./cliente"

const resposta = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json" },
  })

describe("enviarJson (RF-002)", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("renova a sessão uma vez no 401 e repete a chamada", async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValueOnce(resposta(401, { code: "NAO_AUTENTICADO", error: "Sessão expirada." }))
      .mockResolvedValueOnce(resposta(200, { ok: true }))
      .mockResolvedValueOnce(resposta(200, { id: "p1" }))
    vi.stubGlobal("fetch", fetchFalso)

    await expect(enviarJson("GET", "/api/v1/pedidos/p1")).resolves.toEqual({ id: "p1" })
    expect(fetchFalso.mock.calls.map((c) => c[0])).toEqual([
      "/api/v1/pedidos/p1",
      "/api/auth/refresh",
      "/api/v1/pedidos/p1",
    ])
  })

  it("compartilha uma única chamada de refresh entre requisições 401 concorrentes", async () => {
    let liberarRefresh!: () => void
    const refreshPendente = new Promise<Response>((resolve) => {
      liberarRefresh = () => resolve(resposta(200, { ok: true }))
    })
    let chamadasRefresh = 0
    const tentativas: Record<string, number> = {}
    const fetchFalso = vi.fn((url: string) => {
      if (url === "/api/auth/refresh") {
        chamadasRefresh += 1
        return refreshPendente
      }
      tentativas[url] = (tentativas[url] ?? 0) + 1
      if (tentativas[url] === 1) return Promise.resolve(resposta(401, { code: "NAO_AUTENTICADO" }))
      return Promise.resolve(resposta(200, { url }))
    })
    vi.stubGlobal("fetch", fetchFalso)

    const p1 = enviarJson("GET", "/api/v1/a")
    const p2 = enviarJson("GET", "/api/v1/b")
    await Promise.resolve()
    liberarRefresh()

    await expect(Promise.all([p1, p2])).resolves.toEqual([{ url: "/api/v1/a" }, { url: "/api/v1/b" }])
    expect(chamadasRefresh).toBe(1)
  })

  it("vai para o login com destino quando a renovação falha", async () => {
    const assign = vi.fn()
    vi.stubGlobal("window", { location: { pathname: "/pedidos", search: "?v=1", assign } })
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(resposta(401, { code: "NAO_AUTENTICADO", error: "Sessão expirada." }))
        .mockResolvedValueOnce(resposta(401, { code: "NAO_AUTENTICADO" })),
    )

    await expect(enviarJson("GET", "/api/v1/pedidos")).rejects.toBeInstanceOf(ErroApi)
    expect(assign).toHaveBeenCalledWith("/login?destino=%2Fpedidos%3Fv%3D1")
  })

  it("não tenta renovar em rotas /api/auth/*", async () => {
    const fetchFalso = vi
      .fn()
      .mockResolvedValueOnce(resposta(401, { code: "CREDENCIAIS_INVALIDAS", error: "E-mail ou senha incorretos." }))
    vi.stubGlobal("fetch", fetchFalso)

    await expect(enviarJson("POST", "/api/auth/login", {})).rejects.toMatchObject({
      code: "CREDENCIAIS_INVALIDAS",
    })
    expect(fetchFalso).toHaveBeenCalledTimes(1)
  })
})
