import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

import {
  digitoVerificadorChaveNfce,
  extrairNfceSpDoTexto,
  htmlNfceParaTexto,
  normalizarUrlNfceSp,
  validarChaveNfce,
} from "@/lib/domain/nfce-sefaz-sp"

const fixture = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "__fixtures__/nfce-sp-consulta-qr.html"),
  "utf8",
)

describe("normalizarUrlNfceSp", () => {
  it("aceita URL do QR e codifica o parâmetro p", () => {
    const url = normalizarUrlNfceSp(
      "https://www.nfce.fazenda.sp.gov.br/qrcode?p=35261201937635003955652080000853331003981590|2|1|1|E3AB7ADD36B7F08B4F97F0AEEDA84786155BECAF",
    )
    expect(url).toContain("nfce.fazenda.sp.gov.br")
    expect(url).toContain("%7C")
    expect(url).not.toMatch(/\?p=[^&]*\|/)
  })

  it("rejeita host estranho", () => {
    expect(normalizarUrlNfceSp("https://evil.example/qrcode?p=1")).toBeNull()
  })
})

describe("chave NFC-e", () => {
  it("valida DV da chave Sonda", () => {
    const chave = "35261201937635003955652080000853331003981590"
    expect(digitoVerificadorChaveNfce(chave.slice(0, 43))).toBe(0)
    expect(validarChaveNfce(chave).ok).toBe(true)
  })
})

describe("extrairNfceSpDoTexto", () => {
  it("extrai os 5 itens e o total 83,14 da fixture SEFAZ", () => {
    const texto = htmlNfceParaTexto(fixture)
    const nfce = extrairNfceSpDoTexto(texto)
    expect(nfce).not.toBeNull()
    expect(nfce!.itens).toHaveLength(5)
    expect(nfce!.valor_total).toBe(83.14)
    expect(nfce!.emitente.razao_social).toMatch(/SONDA/i)
    expect(nfce!.numero).toBe("85333")
    expect(nfce!.serie).toBe("208")
    expect(nfce!.validacoes.qtd_itens_ok).toBe(true)
    expect(nfce!.validacoes.soma_ok).toBe(true)
    expect(nfce!.validacoes.dv_chave_ok).toBe(true)
    expect(nfce!.itens.map((i) => i.descricao)).toEqual([
      expect.stringMatching(/ARROZ ALBARUSKA/i),
      expect.stringMatching(/PAO FRANCES/i),
      expect.stringMatching(/ADOCANTE/i),
      expect.stringMatching(/CAFE MELITTA/i),
      expect.stringMatching(/SUCO DEL VALLE/i),
    ])
  })
})
