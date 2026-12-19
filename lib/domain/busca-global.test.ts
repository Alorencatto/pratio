import { describe, expect, it } from "vitest"

import {
  buscaGlobalSemResultado,
  digitosDaBusca,
  numeroDoPedidoNaBusca,
  podeBuscarClientes,
  podeVerTelefoneNaBusca,
  resultadoBuscaVazio,
  termoDeBuscaNormalizado,
} from "./busca-global"

describe("busca global (RF-512)", () => {
  it("normaliza o termo e limita o tamanho", () => {
    expect(termoDeBuscaNormalizado("  maria  ")).toBe("maria")
    expect(termoDeBuscaNormalizado("a".repeat(90))).toHaveLength(80)
  })

  it("reconhece número de pedido com ou sem cerquilha", () => {
    expect(numeroDoPedidoNaBusca("12")).toBe(12)
    expect(numeroDoPedidoNaBusca("#12")).toBe(12)
    expect(numeroDoPedidoNaBusca("  #7 ")).toBe(7)
    expect(numeroDoPedidoNaBusca("maria")).toBeUndefined()
    expect(numeroDoPedidoNaBusca("0")).toBeUndefined()
  })

  it("extrai dígitos para busca por telefone", () => {
    expect(digitosDaBusca("(11) 99999-0001")).toBe("11999990001")
  })

  it("restringe clientes e telefone a Dono, Gerente e Atendente (D45)", () => {
    for (const papel of ["DONO", "GERENTE", "ATENDENTE"] as const) {
      expect(podeBuscarClientes(papel)).toBe(true)
      expect(podeVerTelefoneNaBusca(papel)).toBe(true)
    }
    for (const papel of ["COZINHA", "ENTREGADOR"] as const) {
      expect(podeBuscarClientes(papel)).toBe(false)
      expect(podeVerTelefoneNaBusca(papel)).toBe(false)
    }
  })

  it("detecta resultado vazio", () => {
    expect(buscaGlobalSemResultado(resultadoBuscaVazio())).toBe(true)
    expect(buscaGlobalSemResultado({
      pedidos: [{ id: "p1", numero: 1, clienteNome: "Ana", clienteTelefone: null }],
      clientes: [],
      produtos: [],
    })).toBe(false)
  })
})
