import { describe, expect, it } from "vitest"

import { traduzirCampoDoPedido, validarPedido } from "./validacao-pedido"

const base = {
  temCliente: true,
  quantidadeDeItens: 1,
  tipoEntrega: "RETIRADA",
  dataEntrega: "2026-12-03",
  janelaInicio: "",
  janelaFim: "",
  endereco: { logradouro: "", bairro: "", cidade: "", uf: "" },
  tipoDesconto: "VALOR" as const,
  valorDesconto: 0,
  descontoMotivo: "",
  observacoes: "",
}

describe("validação do pedido", () => {
  it("aceita retirada simples", () => {
    expect(validarPedido(base)).toEqual([])
  })

  it("exige cliente, itens, endereço da entrega, janela válida e motivo do desconto", () => {
    const erros = validarPedido({ ...base, temCliente: false, quantidadeDeItens: 0, tipoEntrega: "ENTREGA", janelaInicio: "12:00", janelaFim: "11:00", valorDesconto: 500 })
    expect(erros.map((e) => e.campo)).toEqual([
      "clienteId",
      "itens",
      "janelaFim",
      "enderecoEntrega.logradouro",
      "enderecoEntrega.bairro",
      "enderecoEntrega.cidade",
      "enderecoEntrega.uf",
      "descontoMotivo",
    ])
  })

  it("traduz campos do 422", () => {
    expect(traduzirCampoDoPedido("enderecoEntrega.uf")).toMatch(/endereço/)
    expect(traduzirCampoDoPedido("itens.0.quantidade")).toMatch(/1 a 999/)
  })
})
