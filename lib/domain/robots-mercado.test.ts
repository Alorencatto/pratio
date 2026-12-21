import { describe, expect, it } from "vitest"

import {
  disallowsDoRobots,
  garantirUrlPermitida,
  ROTAS_PROIBIDAS_TENDA,
  urlProibida,
} from "./robots-mercado"

describe("robots da Tenda", () => {
  it("bloqueia busca e region_id", () => {
    expect(urlProibida("https://www.tendaatacado.com.br/busca?q=arroz", ROTAS_PROIBIDAS_TENDA)).toBe(true)
    expect(urlProibida("https://www.tendaatacado.com.br/produto/arroz?region_id=1", ROTAS_PROIBIDAS_TENDA)).toBe(true)
    expect(urlProibida("https://www.tendaatacado.com.br/produto/arroz-5kg", ROTAS_PROIBIDAS_TENDA)).toBe(false)
    expect(() => garantirUrlPermitida("https://www.tendaatacado.com.br/busca?q=leite", ROTAS_PROIBIDAS_TENDA)).toThrow(/robots/)
  })

  it("lê Disallow do robots.txt", () => {
    const regras = disallowsDoRobots("User-agent: *\nDisallow: /busca?q=\nDisallow: /login\n")
    expect(regras).toEqual(["/busca?q=", "/login"])
  })
})
