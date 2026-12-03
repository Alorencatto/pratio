import { describe, expect, it } from "vitest"
import {
  destinosPossiveis,
  ehRetrocesso,
  podeCancelar,
  podeEditarItens,
  podeTransicionar,
  proximosStatus,
  statusAnteriores,
} from "./status-pedido"

describe("status de pedido - RF-403/408/409 (ADR 0042: transições livres)", () => {
  it("permite saltos e qualquer papel autenticado", () => {
    expect(podeTransicionar("PRONTO", "SAIU_PARA_ENTREGA", "RETIRADA", "DONO").ok).toBe(true)
    expect(podeTransicionar("PRONTO", "ENTREGUE", "RETIRADA", "DONO").ok).toBe(true)
    expect(podeTransicionar("CONFIRMADO", "EM_PRODUCAO", "ENTREGA", "COZINHA").ok).toBe(true)
    expect(podeTransicionar("CONFIRMADO", "EM_PRODUCAO", "ENTREGA", "ATENDENTE").ok).toBe(true)
    expect(podeTransicionar("PRONTO", "PENDENTE", "RETIRADA", "DONO").ok).toBe(true)
    expect(podeTransicionar("EM_PRODUCAO", "ENTREGUE", "RETIRADA", "ATENDENTE").ok).toBe(true)
    expect(proximosStatus("PENDENTE", "RETIRADA", "ATENDENTE")).toEqual(["CONFIRMADO", "CANCELADO"])
  })

  it("define edição e cancelamento", () => {
    expect(podeEditarItens("CONFIRMADO")).toBe(true)
    expect(podeEditarItens("EM_PRODUCAO")).toBe(false)
    expect(podeCancelar("PRONTO")).toBe(true)
    expect(podeCancelar("SAIU_PARA_ENTREGA")).toBe(false)
  })
})

describe("status de pedido - passos para trás e destinos (ADR 0042)", () => {
  it("permite voltar e saltar para qualquer status anterior", () => {
    expect(podeTransicionar("CONFIRMADO", "PENDENTE", "RETIRADA", "ATENDENTE").ok).toBe(true)
    expect(podeTransicionar("EM_PRODUCAO", "CONFIRMADO", "RETIRADA", "COZINHA").ok).toBe(true)
    expect(podeTransicionar("PRONTO", "EM_PRODUCAO", "ENTREGA", "COZINHA").ok).toBe(true)
    expect(podeTransicionar("SAIU_PARA_ENTREGA", "PRONTO", "ENTREGA", "ENTREGADOR").ok).toBe(true)
    expect(podeTransicionar("PRONTO", "CONFIRMADO", "RETIRADA", "DONO").ok).toBe(true)
  })

  it("bloqueia só identidade e cancelado terminal", () => {
    expect(podeTransicionar("PENDENTE", "PENDENTE", "RETIRADA", "DONO")).toMatchObject({
      ok: false,
      code: "TRANSICAO_INVALIDA",
    })
    expect(podeTransicionar("CANCELADO", "PENDENTE", "RETIRADA", "DONO").ok).toBe(false)
    expect(podeTransicionar("SAIU_PARA_ENTREGA", "CANCELADO", "ENTREGA", "DONO").ok).toBe(false)
  })

  it("reabrir entregue funciona para qualquer papel e tipo", () => {
    expect(podeTransicionar("ENTREGUE", "PRONTO", "RETIRADA", "DONO").ok).toBe(true)
    expect(podeTransicionar("ENTREGUE", "SAIU_PARA_ENTREGA", "ENTREGA", "DONO").ok).toBe(true)
    expect(podeTransicionar("ENTREGUE", "PRONTO", "ENTREGA", "DONO").ok).toBe(true)
    expect(podeTransicionar("ENTREGUE", "SAIU_PARA_ENTREGA", "RETIRADA", "DONO").ok).toBe(true)
    expect(podeTransicionar("ENTREGUE", "PRONTO", "RETIRADA", "GERENTE").ok).toBe(true)
  })

  it("cancelado continua terminal", () => {
    expect(destinosPossiveis("CANCELADO", "RETIRADA", "DONO")).toEqual([])
    expect(podeTransicionar("CANCELADO", "PENDENTE", "RETIRADA", "DONO").ok).toBe(false)
  })

  it("lista destinos livres: avanços, voltas e cancelar; próximos sugerem um passo", () => {
    expect(destinosPossiveis("CONFIRMADO", "RETIRADA", "DONO")).toEqual([
      "EM_PRODUCAO",
      "PRONTO",
      "SAIU_PARA_ENTREGA",
      "ENTREGUE",
      "PENDENTE",
      "CANCELADO",
    ])
    expect(proximosStatus("CONFIRMADO", "RETIRADA", "DONO")).toEqual(["EM_PRODUCAO", "CANCELADO"])
    expect(statusAnteriores("PRONTO", "RETIRADA", "DONO")).toEqual(["EM_PRODUCAO"])
    expect(statusAnteriores("ENTREGUE", "RETIRADA", "DONO")).toEqual(["PRONTO"])
    expect(statusAnteriores("ENTREGUE", "ENTREGA", "DONO")).toEqual(["SAIU_PARA_ENTREGA"])
    expect(statusAnteriores("PENDENTE", "RETIRADA", "DONO")).toEqual([])
    expect(ehRetrocesso("PRONTO", "EM_PRODUCAO")).toBe(true)
    expect(ehRetrocesso("PRONTO", "PENDENTE")).toBe(true)
    expect(ehRetrocesso("PRONTO", "ENTREGUE")).toBe(false)
  })
})
