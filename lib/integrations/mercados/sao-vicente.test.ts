import { readFileSync } from "node:fs"
import path from "node:path"

import { describe, expect, it } from "vitest"

import { lerCategoriaSaoVicente } from "./sao-vicente"

const FIXTURES = path.resolve(import.meta.dirname, "../../../tests/fixtures/mercados")
const fixture = (nome: string) => readFileSync(path.join(FIXTURES, nome), "utf8")

describe("adaptador São Vicente com fixtures", () => {
  it("lê a grade pública e ignora item sem preço válido", async () => {
    const html = fixture("sao-vicente-grade.html")
    const ofertas = await lerCategoriaSaoVicente(async () => new Response(html, { status: 200 }), "https://www.svicente.com.br/mercearia")
    expect(ofertas).toHaveLength(2)
    expect(ofertas[0]).toMatchObject({
      codigoExterno: "59307",
      nome: "Feijão Carioca Broto Legal Pacote 1kg",
      precoCentavos: 1159,
      url: "https://www.svicente.com.br/feij%C3%A3o-carioca-broto-legal-pacote-1kg-59307.html",
    })
  })

  it("falha com ErroParserMercado quando o layout da grade muda", async () => {
    const html = fixture("sao-vicente-layout-mudado.html")
    await expect(
      lerCategoriaSaoVicente(async () => new Response(html, { status: 200 }), "https://www.svicente.com.br/mercearia"),
    ).rejects.toThrow(/grade de produtos não encontrada/)
  })
})
