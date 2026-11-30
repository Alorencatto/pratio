import { SignJWT } from "jose"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { reiniciarEnvParaTestes } from "@/lib/config/env"

import {
  assinarAcesso,
  assinarRefresh,
  assinarTokenEmail,
  hashToken,
  impressao,
  verificarAcesso,
  verificarRefresh,
  verificarTokenEmail,
} from "./tokens"

const SEGREDO = "s".repeat(40)

describe("tokens", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgresql://x")
    vi.stubEnv("JWT_SECRET", SEGREDO)
    vi.stubEnv("JWT_REFRESH_SECRET", "r".repeat(40))
    vi.stubEnv("APP_URL", "http://localhost:3000")
    reiniciarEnvParaTestes()
  })

  it("access token: ida e volta e rejeita o de outra audiência", async () => {
    const token = await assinarAcesso({ sub: "u1", sid: "s1", tid: "t1", sa: false })
    expect(await verificarAcesso(token)).toEqual({ sub: "u1", sid: "s1", tid: "t1", sa: false })
    expect(await verificarRefresh(token)).toBeNull()
    expect(await verificarTokenEmail("verificar-email", token)).toBeNull()
  })

  it("access sem tenant (equipe da plataforma)", async () => {
    const token = await assinarAcesso({ sub: "u1", sid: "s1", tid: null, sa: true })
    expect(await verificarAcesso(token)).toEqual({ sub: "u1", sid: "s1", tid: null, sa: true })
  })

  it("refresh é assinado com outra chave e cada emissão é única", async () => {
    const a = await assinarRefresh({ sub: "u1", sid: "s1" })
    const b = await assinarRefresh({ sub: "u1", sid: "s1" })
    expect(a).not.toBe(b)
    expect(await verificarRefresh(a)).toEqual({ sub: "u1", sid: "s1" })
    expect(await verificarAcesso(a)).toBeNull()
  })

  it("rejeita token expirado, adulterado e sem assinatura (alg none)", async () => {
    const expirado = await new SignJWT({ sid: "s1" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("u1")
      .setIssuer("pratio")
      .setAudience("pratio:acesso")
      .setExpirationTime(Math.floor(Date.now() / 1000) - 10)
      .sign(new TextEncoder().encode(SEGREDO))
    expect(await verificarAcesso(expirado)).toBeNull()

    const valido = await assinarAcesso({ sub: "u1", sid: "s1", tid: null, sa: false })
    expect(await verificarAcesso(valido.slice(0, -2) + "xx")).toBeNull()

    const semAssinatura = [
      Buffer.from('{"alg":"none"}').toString("base64url"),
      Buffer.from('{"sub":"u1","sid":"s1","sa":true,"iss":"pratio","aud":"pratio:acesso"}').toString("base64url"),
      "",
    ].join(".")
    expect(await verificarAcesso(semAssinatura)).toBeNull()
  })

  it("token de e-mail é específico por finalidade e carrega a impressão", async () => {
    const token = await assinarTokenEmail("redefinir-senha", "u1", impressao("hash-antigo"))
    expect(await verificarTokenEmail("redefinir-senha", token)).toEqual({ userId: "u1", fingerprint: impressao("hash-antigo") })
    expect(await verificarTokenEmail("verificar-email", token)).toBeNull()
    expect(impressao("hash-novo")).not.toBe(impressao("hash-antigo"))
  })

  it("hashToken é determinístico e não reversível à vista", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"))
    expect(hashToken("abc")).toMatch(/^[0-9a-f]{64}$/)
    expect(hashToken("abc")).not.toContain("abc")
  })
})
