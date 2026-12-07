import { describe, expect, it } from "vitest"

import {
  marcaViaCanal,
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
  })

  it("formata a marca do canal", () => {
    expect(marcaViaCanal("TELEGRAM", "Ana")).toBe("via Telegram (Ana)")
    expect(marcaViaCanal("WHATSAPP", "Bia")).toBe("via WhatsApp (Bia)")
    expect(marcaViaCanal(null, "Ana")).toBeUndefined()
  })
})
