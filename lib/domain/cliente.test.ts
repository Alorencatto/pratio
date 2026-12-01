import { describe, expect, it } from "vitest"

import {
  ehUfValida,
  extrairEndereco,
  formatarEnderecoResumo,
  linkMapaEndereco,
  normalizarCep,
  normalizarDocumento,
  resumoHistoricoPedidos,
} from "./cliente"

describe("domínio de cliente — RF-701 e RF-702", () => {
  it("valida UF brasileira e normaliza CEP e CPF/CNPJ", () => {
    expect(ehUfValida("sp")).toBe(true)
    expect(ehUfValida("XX")).toBe(false)
    expect(normalizarCep("01310100")).toBe("01310-100")
    expect(normalizarCep("01310-100")).toBe("01310-100")
    expect(normalizarCep("123")).toBeNull()
    expect(normalizarDocumento("123.456.789-01")).toBe("12345678901")
    expect(normalizarDocumento("12.345.678/0001-99")).toBe("12345678000199")
    expect(normalizarDocumento("111.111.111-11")).toBeNull()
    expect(normalizarDocumento("123")).toBeNull()
  })

  it("formata resumo de endereço e monta link de mapa apenas com dados suficientes", () => {
    const endereco = extrairEndereco({
      logradouro: "Av. Paulista",
      numero: "1000",
      complemento: "Apto 42",
      bairro: "Bela Vista",
      cidade: "São Paulo",
      uf: "sp",
      cep: "01310-100",
    })
    expect(endereco).not.toBeNull()
    expect(formatarEnderecoResumo(endereco)).toBe(
      "Av. Paulista, 1000 (Apto 42) · Bela Vista · São Paulo/SP · CEP 01310-100",
    )
    const link = linkMapaEndereco(endereco)
    expect(link).toContain("https://www.google.com/maps/search/?api=1&query=")
    expect(decodeURIComponent(link!)).toContain("Av. Paulista, 1000")
    expect(linkMapaEndereco({ logradouro: "Rua Sem Cidade" })).toBeNull()
  })

  it("calcula resumo histórico excluindo cancelados e preservando centavos", () => {
    const resumo = resumoHistoricoPedidos([
      { status: "ENTREGUE", totalCentavos: 3500, dataEntrega: "2026-12-01" },
      { status: "CONFIRMADO", totalCentavos: 4200, dataEntrega: "2026-12-03" },
      { status: "CANCELADO", totalCentavos: 9900, dataEntrega: "2026-12-05" },
    ])
    expect(resumo.totalPedidosElegiveis).toBe(2)
    expect(resumo.totalPedidosCancelados).toBe(1)
    expect(resumo.totalGastoCentavos).toBe(7700)
    expect(resumo.ultimoPedidoEm).toBe("2026-12-03")
  })
})
