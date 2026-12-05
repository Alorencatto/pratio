import { describe, expect, it } from "vitest"
import { conferirLinha } from "./recebimento-compra"

const esperado = { quantidade: "10", precoTotalCentavos: 500, unidadeBase: "UN", nome: "Ovos" }
const recebido = { quantidadeRecebida: "10.000", precoRecebidoCentavos: 500, motivoDivergencia: "" }

describe("conferência de compra", () => {
  it("compara quantidades decimais pelo valor", () => {
    expect(conferirLinha(esperado, recebido)).toBeNull()
  })

  it("registra divergência só na quantidade", () => {
    expect(conferirLinha(esperado, { ...recebido, quantidadeRecebida: "8", motivoDivergencia: "Vieram oito" })).toBe("Vieram oito")
  })

  it("registra a falta total com motivo", () => {
    expect(conferirLinha(esperado, { quantidadeRecebida: "0", precoRecebidoCentavos: 0, motivoDivergencia: "Faltou" })).toBe("Faltou")
  })

  it("exige motivo se apenas o preço divergir", () => {
    expect(() => conferirLinha(esperado, { ...recebido, precoRecebidoCentavos: 600 })).toThrow(/motivo/)
  })

  it("recusa quantidade fracionária em unidades e cobrança de item ausente", () => {
    expect(() => conferirLinha(esperado, { ...recebido, quantidadeRecebida: "1.5" })).toThrow(/inteiro/)
    expect(() => conferirLinha(esperado, { ...recebido, quantidadeRecebida: "0" })).toThrow(/zero/)
  })
})
