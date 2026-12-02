import { describe, expect, it } from "vitest"

import {
  crc16Pix,
  gerarPayloadPix,
  montarPixDoPedido,
  normalizarChavePix,
  sanitizarTextoPix,
  txidDoPedido,
} from "./pix"

/** Exemplo estático do Manual de Padrões para Iniciação do Pix (BCB), seção 2.6.3: chave aleatória, sem valor. */
const EXEMPLO_OFICIAL_BCB =
  "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D"

/** Lê o payload em campos (ID, valor), sem depender do gerador. */
function lerCampos(payload: string): Record<string, string> {
  const campos: Record<string, string> = {}
  let i = 0
  while (i < payload.length) {
    const id = payload.slice(i, i + 2)
    const tamanho = Number(payload.slice(i + 2, i + 4))
    campos[id] = payload.slice(i + 4, i + 4 + tamanho)
    i += 4 + tamanho
  }
  return campos
}

function crcConfere(payload: string) {
  return payload.slice(-4) === crc16Pix(payload.slice(0, -4))
}

describe("RF-311: CRC16 do Pix", () => {
  it("usa CRC-16/CCITT-FALSE: vetor padrão '123456789' = 29B1", () => {
    expect(crc16Pix("123456789")).toBe("29B1")
  })

  it("devolve sempre 4 caracteres hexadecimais maiúsculos", () => {
    expect(crc16Pix("")).toBe("FFFF")
    expect(crc16Pix("a")).toMatch(/^[0-9A-F]{4}$/)
  })
})

describe("RF-311: normalização e tipo da chave Pix", () => {
  it("CPF válido, com ou sem máscara, vira só dígitos", () => {
    expect(normalizarChavePix("529.982.247-25")).toEqual({ tipo: "CPF", valor: "52998224725" })
    expect(normalizarChavePix("52998224725")).toEqual({ tipo: "CPF", valor: "52998224725" })
  })

  it("recusa CPF com dígito verificador errado ou repetido", () => {
    expect(normalizarChavePix("529.982.247-26")).toBeNull()
    expect(normalizarChavePix("111.111.111-11")).toBeNull()
  })

  it("CNPJ numérico válido, com ou sem máscara", () => {
    expect(normalizarChavePix("11.222.333/0001-81")).toEqual({ tipo: "CNPJ", valor: "11222333000181" })
    expect(normalizarChavePix("11222333000182")).toBeNull()
  })

  it("CNPJ alfanumérico válido (exemplo da Receita: 12.ABC.345/01DE-35), em maiúsculas", () => {
    expect(normalizarChavePix("12.ABC.345/01DE-35")).toEqual({ tipo: "CNPJ", valor: "12ABC34501DE35" })
    expect(normalizarChavePix("12abc34501de35")).toEqual({ tipo: "CNPJ", valor: "12ABC34501DE35" })
    expect(normalizarChavePix("12.ABC.345/01DE-36")).toBeNull()
  })

  it("telefone com DDD vira E.164, com ou sem +55", () => {
    expect(normalizarChavePix("(11) 99999-0001")).toEqual({ tipo: "TELEFONE", valor: "+5511999990001" })
    expect(normalizarChavePix("+55 11 99999-0001")).toEqual({ tipo: "TELEFONE", valor: "+5511999990001" })
  })

  it("e-mail em minúsculas, com limite de 77 caracteres", () => {
    expect(normalizarChavePix("  Maria@Exemplo.COM ")).toEqual({ tipo: "EMAIL", valor: "maria@exemplo.com" })
    expect(normalizarChavePix(`${"a".repeat(70)}@exemplo.com`)).toBeNull()
    expect(normalizarChavePix("sem-arroba.com")).toBeNull()
  })

  it("chave aleatória (UUID) em minúsculas", () => {
    expect(normalizarChavePix("123E4567-E12B-12D1-A456-426655440000")).toEqual({
      tipo: "ALEATORIA",
      valor: "123e4567-e12b-12d1-a456-426655440000",
    })
  })

  it("recusa texto livre e vazio", () => {
    expect(normalizarChavePix("chave-secreta-pix-42")).toBeNull()
    expect(normalizarChavePix("")).toBeNull()
    expect(normalizarChavePix("   ")).toBeNull()
  })
})

describe("RF-311: textos do recebedor e txid", () => {
  it("nome e cidade viram ASCII sem acentos nem símbolos, respeitando o limite do padrão", () => {
    expect(sanitizarTextoPix("Doçaria da Vó & Cia — Ltda", 25)).toBe("Docaria da Vo Cia Ltda")
    expect(sanitizarTextoPix("São José dos Campos", 15)).toBe("Sao Jose dos Ca")
    expect(sanitizarTextoPix("  Fulano   de  Tal ", 25)).toBe("Fulano de Tal")
  })

  it("txid do pedido é estável, alfanumérico e cabe em 25 caracteres", () => {
    expect(txidDoPedido(42)).toBe("PED000042")
    expect(txidDoPedido(1234567)).toBe("PED1234567")
    expect(txidDoPedido(42)).toMatch(/^[A-Za-z0-9]{1,25}$/)
  })
})

describe("RF-311: payload do Pix estático", () => {
  const base = {
    chave: "123e4567-e12b-12d1-a456-426655440000",
    nomeRecebedor: "Fulano de Tal",
    cidadeRecebedor: "BRASILIA",
  }

  it("reproduz exatamente o exemplo oficial do BCB (sem valor, txid ***)", () => {
    expect(gerarPayloadPix(base)).toBe(EXEMPLO_OFICIAL_BCB)
  })

  it("inclui o valor em reais com duas casas, calculado a partir de centavos inteiros", () => {
    const casos: [number, string][] = [
      [1, "0.01"],
      [100, "1.00"],
      [1250, "12.50"],
      [123456, "1234.56"],
    ]
    for (const [centavos, esperado] of casos) {
      const payload = gerarPayloadPix({ ...base, valorCentavos: centavos })
      expect(lerCampos(payload)["54"]).toBe(esperado)
      expect(crcConfere(payload)).toBe(true)
    }
  })

  it("sem valor (ou valor zero) não inclui o campo 54", () => {
    expect(lerCampos(gerarPayloadPix({ ...base, valorCentavos: null }))).not.toHaveProperty("54")
    expect(lerCampos(gerarPayloadPix({ ...base, valorCentavos: 0 }))).not.toHaveProperty("54")
  })

  it("recusa valor negativo, fracionário ou grande demais para o campo", () => {
    expect(() => gerarPayloadPix({ ...base, valorCentavos: -1 })).toThrow()
    expect(() => gerarPayloadPix({ ...base, valorCentavos: 10.5 })).toThrow()
    expect(() => gerarPayloadPix({ ...base, valorCentavos: 1e15 })).toThrow()
  })

  it("grava o txid no campo 62-05 e normaliza nome e cidade", () => {
    const payload = gerarPayloadPix({
      ...base,
      nomeRecebedor: "Doçaria da Vó",
      cidadeRecebedor: "São Paulo",
      txid: "PED000042",
    })
    const campos = lerCampos(payload)
    expect(campos["59"]).toBe("Docaria da Vo")
    expect(campos["60"]).toBe("Sao Paulo")
    expect(lerCampos(campos["62"]!)["05"]).toBe("PED000042")
    expect(crcConfere(payload)).toBe(true)
  })

  it("monta o campo 26 com o GUI do Pix e a chave", () => {
    const payload = gerarPayloadPix({ ...base, chave: "maria@exemplo.com" })
    expect(lerCampos(lerCampos(payload)["26"]!)).toEqual({ "00": "br.gov.bcb.pix", "01": "maria@exemplo.com" })
  })

  it("campos fixos: moeda 986, país BR e categoria 0000", () => {
    const campos = lerCampos(gerarPayloadPix(base))
    expect(campos["00"]).toBe("01")
    expect(campos["52"]).toBe("0000")
    expect(campos["53"]).toBe("986")
    expect(campos["58"]).toBe("BR")
  })

  it("aceita a chave em formato livre e normaliza antes de gravar", () => {
    const campos = lerCampos(gerarPayloadPix({ ...base, chave: "(11) 99999-0001" }))
    expect(lerCampos(campos["26"]!)["01"]).toBe("+5511999990001")
  })

  it("recusa chave inválida, nome ou cidade vazios e txid fora do padrão", () => {
    expect(() => gerarPayloadPix({ ...base, chave: "chave-invalida" })).toThrow(/chave Pix/i)
    expect(() => gerarPayloadPix({ ...base, nomeRecebedor: "   " })).toThrow(/nome/i)
    expect(() => gerarPayloadPix({ ...base, cidadeRecebedor: "###" })).toThrow(/cidade/i)
    expect(() => gerarPayloadPix({ ...base, txid: "PED-42" })).toThrow(/identificador/i)
    expect(() => gerarPayloadPix({ ...base, txid: "A".repeat(26) })).toThrow(/identificador/i)
  })

  it("nunca produz campo com mais de 99 caracteres e mantém o CRC correto", () => {
    const payload = gerarPayloadPix({
      chave: `${"a".repeat(60)}@exemplo.com`.slice(0, 77),
      nomeRecebedor: "N".repeat(40),
      cidadeRecebedor: "C".repeat(40),
      valorCentavos: 99_999,
      txid: "PED999999",
    })
    const campos = lerCampos(payload)
    expect(campos["59"]).toHaveLength(25)
    expect(campos["60"]).toHaveLength(15)
    expect(crcConfere(payload)).toBe(true)
  })
})

describe("RF-311: Pix do pedido (saldo e configuração)", () => {
  const config = {
    chavePix: "529.982.247-25",
    nomeRecebedor: "Cozinha da Ana",
    cidadeRecebedor: "Sao Paulo",
  }

  it("usa o saldo exato em centavos e o txid derivado do número do pedido", () => {
    const payload = montarPixDoPedido({ ...config, saldoCentavos: 4590, numeroPedido: 7 })
    expect(payload).not.toBeNull()
    const campos = lerCampos(payload!)
    expect(campos["54"]).toBe("45.90")
    expect(lerCampos(campos["62"]!)["05"]).toBe("PED000007")
    expect(lerCampos(campos["26"]!)["01"]).toBe("52998224725")
    expect(crcConfere(payload!)).toBe(true)
  })

  it("saldo parcial gera QR de outro valor, mas com o mesmo txid", () => {
    const total = montarPixDoPedido({ ...config, saldoCentavos: 10_000, numeroPedido: 7 })!
    const parcial = montarPixDoPedido({ ...config, saldoCentavos: 4_000, numeroPedido: 7 })!
    expect(lerCampos(parcial)["54"]).toBe("40.00")
    expect(lerCampos(lerCampos(parcial)["62"]!)["05"]).toBe(lerCampos(lerCampos(total)["62"]!)["05"])
  })

  it("não gera QR quando o saldo é zero (pedido quitado)", () => {
    expect(montarPixDoPedido({ ...config, saldoCentavos: 0, numeroPedido: 7 })).toBeNull()
  })

  it("não gera QR quando falta configuração ou a chave é inválida (negócio legado)", () => {
    expect(montarPixDoPedido({ ...config, chavePix: null, saldoCentavos: 1000, numeroPedido: 1 })).toBeNull()
    expect(montarPixDoPedido({ ...config, chavePix: "chave-secreta-pix-42", saldoCentavos: 1000, numeroPedido: 1 })).toBeNull()
    expect(montarPixDoPedido({ ...config, nomeRecebedor: null, saldoCentavos: 1000, numeroPedido: 1 })).toBeNull()
    expect(montarPixDoPedido({ ...config, cidadeRecebedor: "", saldoCentavos: 1000, numeroPedido: 1 })).toBeNull()
  })
})
