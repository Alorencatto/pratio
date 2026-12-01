import { describe, expect, it } from "vitest"

import { cssDaMarca } from "./marca"

describe("tokens de marca", () => {
  it("produz apenas tokens semânticos de uma cor normalizada", () => {
    expect(cssDaMarca("#16a34a")).toContain("--color-accent: light-dark(#16A34A, #16A34A)")
    expect(cssDaMarca("#16a34a")).toContain("--color-on-accent: light-dark(#000000, #000000)")
  })

  it("não usa entrada inválida como CSS", () => {
    expect(cssDaMarca("red; color: black")).not.toContain("red;")
    expect(cssDaMarca("red; color: black")).toContain("#16A34A")
  })

  it("usa a cor padrão para uma cor legada sem contraste", () => {
    expect(cssDaMarca("#F0F0F0")).toContain("--color-accent: light-dark(#16A34A, #16A34A)")
  })

  it("usa o token de foco do Astryx", () => {
    expect(cssDaMarca("#16A34A")).toContain("--focus-outline-color: light-dark(")
  })

  it("sobrescreve os tokens que o painel usa em superfícies, seleção, ícones e texto", () => {
    const css = cssDaMarca("#16A34A")
    expect(css).toContain("--color-background-body:")
    expect(css).toContain("--color-background-surface:")
    expect(css).toContain("--color-background-card:")
    expect(css).toContain("--color-neutral:")
    expect(css).toContain("--color-accent-muted:")
    expect(css).toContain("--color-text-accent:")
    expect(css).toContain("--color-icon-accent:")
  })

  it("permite limitar os tokens a uma superfície da marca", () => {
    expect(cssDaMarca("#16A34A", "[data-marca-tenant='doces']")).toMatch(/^\[data-marca-tenant='doces'\] \{/)
  })
})
