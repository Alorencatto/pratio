import { describe, expect, it } from "vitest"

import { ErroDeNegocio } from "@/lib/http/erros"

import {
  ehTransacaoExpirada,
  erroDeTransacaoExpirada,
  mensagemDiagnosticoSegura,
} from "./erros-prisma"

describe("erros Prisma do assistente (RF-1307)", () => {
  it("reconhece P2028 sem vazar detalhes sensíveis", () => {
    const bruto = { code: "P2028", message: "Transaction API error: ... DATABASE_URL=secret" }
    expect(ehTransacaoExpirada(bruto)).toBe(true)
    const negocio = erroDeTransacaoExpirada(bruto)
    expect(negocio).toBeInstanceOf(ErroDeNegocio)
    expect(negocio).toMatchObject({ code: "TRANSACAO_EXPIRADA", status: 503 })
    expect(negocio?.message).not.toMatch(/DATABASE_URL|secret/i)
    expect(mensagemDiagnosticoSegura(bruto, 5123)).toBe("codigo=P2028; duracaoMs=5123")
  })

  it("ignora outros códigos", () => {
    expect(erroDeTransacaoExpirada({ code: "P2002" })).toBeNull()
    expect(ehTransacaoExpirada(new Error("falha"))).toBe(false)
  })
})
