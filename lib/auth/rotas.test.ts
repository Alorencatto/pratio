import { describe, expect, it } from "vitest"

import { SLUGS_RESERVADOS } from "@/lib/domain/slug"

import { ehRotaProtegida, PREFIXOS_PROTEGIDOS } from "./rotas"

describe("rotas protegidas", () => {
  it("protege o painel e os filhos, mas não prefixos parecidos", () => {
    expect(ehRotaProtegida("/hoje")).toBe(true)
    expect(ehRotaProtegida("/pedidos/123")).toBe(true)
    expect(ehRotaProtegida("/hojeee")).toBe(false)
    expect(ehRotaProtegida("/login")).toBe(false)
    expect(ehRotaProtegida("/doces-da-ana")).toBe(false) // vitrine pública
  })

  it("todo prefixo protegido é slug reservado (a vitrine nunca pode ocupá-lo)", () => {
    for (const prefixo of PREFIXOS_PROTEGIDOS) {
      const slug = prefixo.slice(1)
      expect(SLUGS_RESERVADOS.has(slug), `reserve o slug "${slug}"`).toBe(true)
    }
  })
})
