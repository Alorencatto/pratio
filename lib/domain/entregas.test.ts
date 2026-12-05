import { describe, expect, it } from "vitest"

import {
  agruparEntregasDoDia,
  formatarJanelaEntrega,
  ROTULO_SEM_BAIRRO,
  ROTULO_SEM_JANELA,
  statusEntregaDerivado,
  type ItemEntregaAgenda,
} from "./entregas"

function item(parcial: Partial<ItemEntregaAgenda>): ItemEntregaAgenda {
  return {
    pedidoId: parcial.pedidoId ?? "p1",
    entregaId: parcial.entregaId ?? null,
    numero: parcial.numero ?? 1,
    statusPedido: parcial.statusPedido ?? "PRONTO",
    statusEntrega: parcial.statusEntrega ?? "AGUARDANDO",
    janelaInicio: parcial.janelaInicio ?? null,
    janelaFim: parcial.janelaFim ?? null,
    cliente: parcial.cliente ?? { id: "c1", nome: "Ana", telefone: "+5511999990001" },
    endereco: parcial.endereco ?? { logradouro: "Rua A", numero: "10", bairro: "Centro", cidade: "São Paulo", uf: "SP" },
    enderecoResumo: parcial.enderecoResumo ?? "Rua A, 10 · Centro · São Paulo/SP",
    linkMapa: parcial.linkMapa ?? "https://www.google.com/maps/search/?api=1&query=Rua%20A",
    taxaEntregaCentavos: parcial.taxaEntregaCentavos ?? 800,
    totalCentavos: parcial.totalCentavos ?? 3800,
    observacaoEntrega: parcial.observacaoEntrega ?? null,
    observacaoPedido: parcial.observacaoPedido ?? null,
    itensResumo: parcial.itensResumo ?? "1 × Marmita Fit",
  }
}

describe("statusEntregaDerivado", () => {
  it("pedido ENTREGUE manda sobre o status gravado na Entrega", () => {
    expect(statusEntregaDerivado("ENTREGUE", "EM_ROTA")).toBe("ENTREGUE")
    expect(statusEntregaDerivado("ENTREGUE", "AGUARDANDO")).toBe("ENTREGUE")
    expect(statusEntregaDerivado("ENTREGUE", null)).toBe("ENTREGUE")
  })

  it("SAIU_PARA_ENTREGA deriva EM_ROTA e preserva FALHOU registrado", () => {
    expect(statusEntregaDerivado("SAIU_PARA_ENTREGA", null)).toBe("EM_ROTA")
    expect(statusEntregaDerivado("SAIU_PARA_ENTREGA", "AGUARDANDO")).toBe("EM_ROTA")
    expect(statusEntregaDerivado("SAIU_PARA_ENTREGA", "FALHOU")).toBe("FALHOU")
  })

  it("antes da saída usa o status registrado ou AGUARDANDO", () => {
    expect(statusEntregaDerivado("PRONTO", "EM_ROTA")).toBe("EM_ROTA")
    expect(statusEntregaDerivado("PRONTO", null)).toBe("AGUARDANDO")
  })
})

describe("agenda de entregas — RF-603", () => {
  it("formata janelas de entrega e fallback sem janela", () => {
    expect(formatarJanelaEntrega("11:00", "12:00")).toBe("11:00 às 12:00")
    expect(formatarJanelaEntrega("11:00", null)).toBe("A partir de 11:00")
    expect(formatarJanelaEntrega(null, "13:00")).toBe("Até 13:00")
    expect(formatarJanelaEntrega(null, null)).toBe(ROTULO_SEM_JANELA)
  })

  it("agrupa por janela cronológica, bairro alfabético e ordena por logradouro/número", () => {
    const { grupos, resumo } = agruparEntregasDoDia([
      item({ pedidoId: "p4", numero: 4, janelaInicio: null, janelaFim: null, endereco: { logradouro: "Rua Z", bairro: "", cidade: "SP", uf: "SP" }, statusEntrega: "ENTREGUE" }),
      item({ pedidoId: "p2", numero: 2, janelaInicio: "12:00", janelaFim: "13:00", endereco: { logradouro: "Rua Beta", numero: "20", bairro: "Pinheiros", cidade: "SP", uf: "SP" }, statusEntrega: "EM_ROTA" }),
      item({ pedidoId: "p3", numero: 3, janelaInicio: "11:00", janelaFim: "12:00", endereco: { logradouro: "Rua B", numero: "50", bairro: "Centro", cidade: "SP", uf: "SP" } }),
      item({ pedidoId: "p1", numero: 1, janelaInicio: "11:00", janelaFim: "12:00", endereco: { logradouro: "Rua A", numero: "10", bairro: "Centro", cidade: "SP", uf: "SP" } }),
      item({ pedidoId: "p5", numero: 5, janelaInicio: "11:00", janelaFim: "12:00", endereco: { logradouro: "Rua C", numero: "5", bairro: "Bela Vista", cidade: "SP", uf: "SP" } }),
    ])

    expect(resumo).toEqual({ total: 5, aguardando: 3, emRota: 1, entregues: 1, falhas: 0 })
    expect(grupos.map((g) => g.rotulo)).toEqual(["11:00 às 12:00", "12:00 às 13:00", ROTULO_SEM_JANELA])
    expect(grupos[0].bairros.map((b) => b.bairro)).toEqual(["Bela Vista", "Centro"])
    expect(grupos[0].bairros[1].itens.map((i) => i.numero)).toEqual([1, 3])
    expect(grupos[2].bairros[0].bairro).toBe(ROTULO_SEM_BAIRRO)
  })
})
