import { describe, expect, it } from "vitest"
import { destinosPossiveis, ehRetrocesso, podeCancelar, podeEditarItens, podeTransicionar, proximosStatus, statusAnteriores } from "./status-pedido"
describe("status de pedido - RF-403/408/409", () => {
  it("respeita transições por tipo e papel", () => { expect(podeTransicionar("PRONTO", "SAIU_PARA_ENTREGA", "RETIRADA", "DONO").ok).toBe(false); expect(podeTransicionar("PRONTO", "ENTREGUE", "RETIRADA", "DONO").ok).toBe(true); expect(podeTransicionar("CONFIRMADO", "EM_PRODUCAO", "ENTREGA", "COZINHA").ok).toBe(true); expect(podeTransicionar("CONFIRMADO", "EM_PRODUCAO", "ENTREGA", "ATENDENTE").ok).toBe(false); expect(proximosStatus("PENDENTE", "RETIRADA", "ATENDENTE")).toEqual(["CONFIRMADO", "CANCELADO"]) })
  it("define edição e cancelamento", () => { expect(podeEditarItens("CONFIRMADO")).toBe(true); expect(podeEditarItens("EM_PRODUCAO")).toBe(false); expect(podeCancelar("PRONTO")).toBe(true); expect(podeCancelar("SAIU_PARA_ENTREGA")).toBe(false) })
})

describe("status de pedido - passos para trás (ADR 0012)", () => {
  it("permite voltar um passo com o mesmo papel do avanço", () => {
    expect(podeTransicionar("CONFIRMADO", "PENDENTE", "RETIRADA", "ATENDENTE").ok).toBe(true)
    expect(podeTransicionar("EM_PRODUCAO", "CONFIRMADO", "RETIRADA", "COZINHA").ok).toBe(true)
    expect(podeTransicionar("PRONTO", "EM_PRODUCAO", "ENTREGA", "COZINHA").ok).toBe(true)
    expect(podeTransicionar("SAIU_PARA_ENTREGA", "PRONTO", "ENTREGA", "ENTREGADOR").ok).toBe(true)
  })
  it("barra papéis sem permissão e saltos de mais de um passo", () => {
    expect(podeTransicionar("EM_PRODUCAO", "CONFIRMADO", "RETIRADA", "ATENDENTE")).toMatchObject({ ok: false, code: "SEM_PERMISSAO" })
    expect(podeTransicionar("PRONTO", "CONFIRMADO", "RETIRADA", "DONO")).toMatchObject({ ok: false, code: "TRANSICAO_INVALIDA" })
    expect(podeTransicionar("PENDENTE", "PENDENTE", "RETIRADA", "DONO").ok).toBe(false)
  })
  it("reabrir um pedido entregue é só do Dono e respeita o tipo de entrega", () => {
    expect(podeTransicionar("ENTREGUE", "PRONTO", "RETIRADA", "DONO").ok).toBe(true)
    expect(podeTransicionar("ENTREGUE", "SAIU_PARA_ENTREGA", "ENTREGA", "DONO").ok).toBe(true)
    expect(podeTransicionar("ENTREGUE", "PRONTO", "ENTREGA", "DONO").ok).toBe(false)
    expect(podeTransicionar("ENTREGUE", "SAIU_PARA_ENTREGA", "RETIRADA", "DONO").ok).toBe(false)
    expect(podeTransicionar("ENTREGUE", "PRONTO", "RETIRADA", "GERENTE")).toMatchObject({ ok: false, code: "SEM_PERMISSAO" })
  })
  it("cancelado continua terminal", () => {
    expect(destinosPossiveis("CANCELADO", "RETIRADA", "DONO")).toEqual([])
    expect(podeTransicionar("CANCELADO", "PENDENTE", "RETIRADA", "DONO").ok).toBe(false)
  })
  it("lista os destinos: avançar, voltar e cancelar por último; proximosStatus não inclui retrocessos", () => {
    expect(destinosPossiveis("CONFIRMADO", "RETIRADA", "DONO")).toEqual(["EM_PRODUCAO", "PENDENTE", "CANCELADO"])
    expect(proximosStatus("CONFIRMADO", "RETIRADA", "DONO")).toEqual(["EM_PRODUCAO", "CANCELADO"])
    expect(statusAnteriores("PRONTO", "RETIRADA", "DONO")).toEqual(["EM_PRODUCAO"])
    expect(statusAnteriores("ENTREGUE", "RETIRADA", "DONO")).toEqual(["PRONTO"])
    expect(statusAnteriores("PENDENTE", "RETIRADA", "DONO")).toEqual([])
    expect(ehRetrocesso("PRONTO", "EM_PRODUCAO")).toBe(true)
    expect(ehRetrocesso("PRONTO", "ENTREGUE")).toBe(false)
  })
})
