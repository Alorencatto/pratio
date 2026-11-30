import { beforeEach, describe, expect, it, vi } from "vitest"
import { z } from "zod"

import { reiniciarLimitesParaTestes } from "@/lib/auth/rate-limit"
import { reiniciarEnvParaTestes } from "@/lib/config/env"

import { ErroDeNegocio } from "./erros"
import { rota } from "./rota"

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }))

const ORIGEM = "http://localhost:3000"
const CONTEXTO = { params: Promise.resolve({} as Record<string, string>) }
const executar = (handler: (request: Request, contexto: typeof CONTEXTO) => Promise<Response>, request: Request) => handler(request, CONTEXTO)

function pedido(corpo?: string, origem: string | null = ORIGEM, metodo = "POST") {
  const headers = new Headers({ "content-type": "application/json", "x-forwarded-for": "9.9.9.9" })
  if (origem) headers.set("origin", origem)
  return new Request(`${ORIGEM}/api/teste`, { method: metodo, headers, body: corpo })
}

describe("rota()", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgresql://x")
    vi.stubEnv("JWT_SECRET", "x".repeat(40))
    vi.stubEnv("JWT_REFRESH_SECRET", "y".repeat(40))
    vi.stubEnv("APP_URL", ORIGEM)
    vi.stubEnv("RATE_LIMIT_MULTIPLICADOR", "1")
    reiniciarEnvParaTestes()
    reiniciarLimitesParaTestes()
  })

  const ok = rota(async ({ corpo }) => Response.json({ corpo }))

  it("aceita Origin do app e entrega o JSON ao handler", async () => {
    const r = await executar(ok, pedido('{"a":1}'))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ corpo: { a: 1 } })
  })

  it("bloqueia POST sem Origin ou de outro site (CSRF)", async () => {
    for (const origem of [null, "https://evil.com"]) {
      const r = await executar(ok, pedido("{}", origem))
      expect(r.status).toBe(403)
      expect(await r.json()).toMatchObject({ code: "ORIGEM_INVALIDA" })
    }
  })

  it("JSON inválido vira 400 em português", async () => {
    const r = await executar(ok, pedido("{quebrado"))
    expect(r.status).toBe(400)
    expect(await r.json()).toMatchObject({ code: "JSON_INVALIDO", error: expect.stringContaining("JSON") })
  })

  it("erro de validação Zod vira 422 com details", async () => {
    const h = rota(async ({ corpo }) => {
      z.object({ nome: z.string({ error: "Informe o nome." }) }).parse(corpo)
      return Response.json({})
    })
    const r = await executar(h, pedido("{}"))
    expect(r.status).toBe(422)
    expect(await r.json()).toEqual({
      error: "Dados inválidos.",
      code: "VALIDACAO",
      details: [{ campo: "nome", mensagem: "Informe o nome." }],
    })
  })

  it("ErroDeNegocio mantém status e formato { error, code }", async () => {
    const h = rota(async () => {
      throw new ErroDeNegocio(409, "CONFLITO", "Já existe.")
    })
    const r = await executar(h, pedido("{}"))
    expect(r.status).toBe(409)
    expect(await r.json()).toEqual({ error: "Já existe.", code: "CONFLITO" })
  })

  it("falha inesperada vira 500 genérico, sem stack nem mensagem interna", async () => {
    const h = rota(async () => {
      throw new Error("segredo: senha do banco é 123")
    })
    const r = await executar(h, pedido("{}"))
    const texto = await r.text()
    expect(r.status).toBe(500)
    expect(texto).not.toContain("segredo")
    expect(JSON.parse(texto)).toEqual({ error: "Erro inesperado. Tente novamente.", code: "ERRO_INTERNO" })
  })

  it("rate limit responde 429 com Retry-After", async () => {
    const h = rota(async () => Response.json({}), { limite: { nome: "t", regra: { max: 2, janelaMs: 60_000 } } })
    expect((await executar(h, pedido("{}"))).status).toBe(200)
    expect((await executar(h, pedido("{}"))).status).toBe(200)
    const r = await executar(h, pedido("{}"))
    expect(r.status).toBe(429)
    expect(Number(r.headers.get("retry-after"))).toBeGreaterThan(0)
    expect(await r.json()).toMatchObject({ code: "MUITAS_TENTATIVAS" })
  })

  it("GET não exige Origin", async () => {
    const h = rota(async () => Response.json({ ok: true }))
    const r = await executar(h, pedido(undefined, null, "GET"))
    expect(r.status).toBe(200)
  })
})
