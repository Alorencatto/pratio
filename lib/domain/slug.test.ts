import { describe, expect, it } from "vitest"

import { candidatosDeSlug, gerarSlugBase, slugEhValido } from "./slug"

describe("gerarSlugBase", () => {
  it("remove acentos, símbolos e normaliza hífens", () => {
    expect(gerarSlugBase("Doces da Ana & Cia.")).toBe("doces-da-ana-cia")
    expect(gerarSlugBase("  Pão de Queijo da Vovó  ")).toBe("pao-de-queijo-da-vovo")
    expect(gerarSlugBase("Café --- Colonial!!!")).toBe("cafe-colonial")
  })

  it("limita o tamanho sem terminar em hífen", () => {
    const slug = gerarSlugBase("a".repeat(30) + " " + "b".repeat(30))
    expect(slug.length).toBeLessThanOrEqual(40)
    expect(slug.endsWith("-")).toBe(false)
  })

  it("devolve vazio para nomes sem letras ou números", () => {
    expect(gerarSlugBase("!!!")).toBe("")
  })
})

describe("slugEhValido", () => {
  it("rejeita reservados, curtos e com formato inválido", () => {
    expect(slugEhValido("admin")).toBe(false)
    expect(slugEhValido("ab")).toBe(false)
    expect(slugEhValido("-abc")).toBe(false)
    expect(slugEhValido("a--b")).toBe(false)
    expect(slugEhValido("doces-da-ana")).toBe(true)
  })
})

describe("candidatosDeSlug", () => {
  it("começa pelo slug base e depois numera", () => {
    const it = candidatosDeSlug("Doces da Ana")
    expect([it.next().value, it.next().value, it.next().value]).toEqual(["doces-da-ana", "doces-da-ana-2", "doces-da-ana-3"])
  })

  it("não oferece slug reservado e cai para um nome genérico quando o nome não ajuda", () => {
    expect(candidatosDeSlug("Admin").next().value).toBe("admin-2")
    expect(candidatosDeSlug("!!").next().value).toBe("negocio")
  })
})
