import { describe, expect, it } from "vitest"
import { podeCancelar, podeEditarItens, podeTransicionar, proximosStatus } from "./status-pedido"
describe("status de pedido - RF-403/408/409", () => {
  it("respeita transições por tipo e papel", () => { expect(podeTransicionar("PRONTO", "SAIU_PARA_ENTREGA", "RETIRADA", "DONO").ok).toBe(false); expect(podeTransicionar("PRONTO", "ENTREGUE", "RETIRADA", "DONO").ok).toBe(true); expect(podeTransicionar("CONFIRMADO", "EM_PRODUCAO", "ENTREGA", "COZINHA").ok).toBe(true); expect(podeTransicionar("CONFIRMADO", "EM_PRODUCAO", "ENTREGA", "ATENDENTE").ok).toBe(false); expect(proximosStatus("PENDENTE", "RETIRADA", "ATENDENTE")).toEqual(["CONFIRMADO", "CANCELADO"]) })
  it("define edição e cancelamento", () => { expect(podeEditarItens("CONFIRMADO")).toBe(true); expect(podeEditarItens("EM_PRODUCAO")).toBe(false); expect(podeCancelar("PRONTO")).toBe(true); expect(podeCancelar("SAIU_PARA_ENTREGA")).toBe(false) })
})
