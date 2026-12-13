import { describe, expect, it } from "vitest"

import { razaoDeContraste } from "./cor"
import { cssDaMarca } from "./marca"

describe("tokens de marca", () => {
  it.each(["#16a34a", "#ffeb3b"])("aplica %s com texto contrastante nos dois sistemas", (cor) => {
    const css = cssDaMarca(cor)
    expect(css).toContain(`--primary: ${cor.toUpperCase()};`)
    expect(css).toContain("--primary-foreground: #000000;")
    expect(css).toContain("--color-accent: var(--primary);")
    expect(css).toContain("--color-on-accent: var(--primary-foreground);")
    expect(razaoDeContraste(cor, "#000000")).toBeGreaterThanOrEqual(4.5)
  })

  it("preserva a paleta quando a marca está ausente ou é inválida", () => {
    expect(cssDaMarca(null)).toBe("")
    expect(cssDaMarca("red; color: black")).toBe("")
  })

  it("limita a marca ao seletor recebido e preserva superfícies e foco", () => {
    const css = cssDaMarca("#16A34A", ".pratio-marca-autenticada")
    expect(css).toMatch(/^\.pratio-marca-autenticada \{/)
    expect(css).not.toMatch(/--color-background|--focus-outline/)
  })
})
