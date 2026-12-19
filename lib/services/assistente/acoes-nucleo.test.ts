import { describe, expect, it } from "vitest"

import {
  exigirPapelParaDesfazer,
  identidadeDoCanalValida,
  marcaViaCanal,
  mesmaIntencaoDaAcao,
  podeDesfazerAcaoDoAssistente,
  veTodasAsAcoesDoAssistente,
} from "./acoes-nucleo"

describe("regras de ações do assistente no painel", () => {
  it("dono e gerente veem todas; demais não", () => {
    expect(veTodasAsAcoesDoAssistente("DONO")).toBe(true)
    expect(veTodasAsAcoesDoAssistente("GERENTE")).toBe(true)
    expect(veTodasAsAcoesDoAssistente("ATENDENTE")).toBe(false)
  })

  it("só permite desfazer executada dentro de 5 minutos e com papel adequado", () => {
    const agora = new Date("2026-12-07T12:00:00.000Z")
    const executadaEm = new Date("2026-12-07T11:57:00.000Z")
    expect(podeDesfazerAcaoDoAssistente(
      { tipo: "PEDIDO_MUDAR_STATUS", status: "EXECUTADA", executadaEm },
      "ATENDENTE",
      agora,
    )).toBe(true)
    expect(podeDesfazerAcaoDoAssistente(
      { tipo: "PEDIDO_REGISTRAR_PAGAMENTO", status: "EXECUTADA", executadaEm },
      "ATENDENTE",
      agora,
    )).toBe(false)
    expect(podeDesfazerAcaoDoAssistente(
      { tipo: "PEDIDO_REGISTRAR_PAGAMENTO", status: "EXECUTADA", executadaEm },
      "DONO",
      agora,
    )).toBe(true)
    expect(podeDesfazerAcaoDoAssistente(
      { tipo: "PEDIDO_MUDAR_STATUS", status: "EXECUTADA", executadaEm: new Date("2026-12-07T11:50:00.000Z") },
      "DONO",
      agora,
    )).toBe(false)
    expect(podeDesfazerAcaoDoAssistente(
      { tipo: "PEDIDO_CRIAR", status: "EXECUTADA", executadaEm },
      "DONO",
      agora,
    )).toBe(false)
    expect(() => exigirPapelParaDesfazer("PEDIDO_CRIAR", "DONO")).toThrow(/painel/)
  })

  it("formata a marca do canal", () => {
    expect(marcaViaCanal("TELEGRAM", "Ana")).toBe("via Telegram (Ana)")
    expect(marcaViaCanal("WHATSAPP", "Bia")).toBe("via WhatsApp (Bia)")
    expect(marcaViaCanal("MCP", "Ana")).toBe("via MCP (Ana)")
    expect(marcaViaCanal(null, "Ana")).toBeUndefined()
  })

  it("reconhece a mesma intenção de PEDIDO_CRIAR mesmo com chaves JSON reordenadas", () => {
    const entrada = {
      tipo: "PEDIDO_CRIAR" as const,
      parametros: {
        clienteId: "c1",
        itens: [{ produtoId: "p1", quantidade: 2 }],
        tipoEntrega: "RETIRADA" as const,
        dataEntrega: "2099-02-01" as `${number}-${number}-${number}`,
        taxaEntregaCentavos: 0,
        confirmarAoCriar: false,
      },
    }
    const anterior = {
      tipo: "PEDIDO_CRIAR",
      parametros: {
        itens: [{ produtoId: "p1", quantidade: 2 }],
        clienteId: "c1",
        dataEntrega: "2099-02-01",
        tipoEntrega: "RETIRADA",
        confirmarAoCriar: false,
        taxaEntregaCentavos: 0,
      },
    }
    expect(mesmaIntencaoDaAcao(anterior, entrada)).toBe(true)
    expect(mesmaIntencaoDaAcao({
      ...anterior,
      parametros: { ...anterior.parametros, itens: [{ produtoId: "p1", quantidade: 3 }] },
    }, entrada)).toBe(false)
  })

  it("não permite desfazer cancelamento de pedido", () => {
    expect(podeDesfazerAcaoDoAssistente(
      { tipo: "PEDIDO_CANCELAR", status: "EXECUTADA", executadaEm: new Date() },
      "DONO",
    )).toBe(false)
    expect(() => exigirPapelParaDesfazer("PEDIDO_CANCELAR", "DONO")).toThrow(/desfeito/)
  })

  it("valida a identidade do canal na escrita", () => {
    expect(identidadeDoCanalValida("TELEGRAM", "401", "401")).toBe(true)
    expect(identidadeDoCanalValida("TELEGRAM", "401", "402")).toBe(false)
    expect(identidadeDoCanalValida("TELEGRAM", "abc", "abc")).toBe(false)
    expect(identidadeDoCanalValida("WHATSAPP", "bsuid-abc", "5511999990001")).toBe(true)
    expect(identidadeDoCanalValida("WHATSAPP", "5511999990001", "5511999990001")).toBe(true)
    expect(identidadeDoCanalValida("WHATSAPP", "", "5511999990001")).toBe(false)
    expect(identidadeDoCanalValida("WHATSAPP", "bsuid abc", "5511999990001")).toBe(false)
    expect(identidadeDoCanalValida("WHATSAPP", "x".repeat(129), "5511999990001")).toBe(false)
    expect(identidadeDoCanalValida("MCP", "tok_abc", "mcp:tok_abc")).toBe(true)
    expect(identidadeDoCanalValida("MCP", "tok_abc", "tok_abc")).toBe(false)
    expect(identidadeDoCanalValida("MCP", "tok_abc", "mcp:outro")).toBe(false)
    expect(identidadeDoCanalValida("MCP", "", "mcp:")).toBe(false)
  })
})
