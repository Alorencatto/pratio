import { describe, expect, it } from "vitest"

import {
  esquemaMcpListaCompras,
  esquemaMcpPedidos,
  esquemaMcpPedidoDetalhe,
  esquemaMcpProducao,
} from "@/lib/schemas/mcp"

describe("schemas MCP", () => {
  it("aceita status válidos separados por vírgula e rejeita inválido", () => {
    expect(esquemaMcpPedidos.safeParse({ status: "PENDENTE,CONFIRMADO" }).success).toBe(true)
    expect(esquemaMcpPedidos.safeParse({ status: "FOO" }).success).toBe(false)
  })

  it("aceita numero nativo e coerção de string", () => {
    expect(esquemaMcpPedidoDetalhe.parse({ numero: 12 }).numero).toBe(12)
    expect(esquemaMcpPedidoDetalhe.parse({ numero: "12" }).numero).toBe(12)
    expect(esquemaMcpPedidoDetalhe.safeParse({ numero: "abc" }).success).toBe(false)
  })

  it("exige inicio em produção e rejeita dias+ate juntos", () => {
    expect(esquemaMcpProducao.safeParse({}).success).toBe(false)
    expect(esquemaMcpProducao.safeParse({ inicio: "2026-12-12" }).success).toBe(true)
    expect(esquemaMcpListaCompras.safeParse({ dias: 7, ate: "2026-12-20" }).success).toBe(false)
    expect(esquemaMcpListaCompras.parse({ dias: 7 }).dias).toBe(7)
    expect(esquemaMcpListaCompras.parse({ incluirPendentes: true }).incluirPendentes).toBe(true)
  })
})
