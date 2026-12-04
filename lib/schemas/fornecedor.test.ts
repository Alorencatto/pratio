import { describe, expect, it } from "vitest"
import { esquemaFiltrosFornecedores } from "./fornecedor"

describe("filtros de fornecedores", () => {
  it("usa 15 itens por padrão e aceita limite explícito válido", () => {
    expect(esquemaFiltrosFornecedores.parse({})).toMatchObject({ ativo: "true", limite: 15 })
    expect(esquemaFiltrosFornecedores.parse({ limite: "30" }).limite).toBe(30)
    expect(esquemaFiltrosFornecedores.safeParse({ limite: "0" }).success).toBe(false)
  })
})
