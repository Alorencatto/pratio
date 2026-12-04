import { describe, expect, it } from "vitest"
import { esquemaListaComprasRegistradas } from "./compra"
import { esquemaHistoricoEstoque, esquemaHistoricoProduto, esquemaListaEstoque } from "./estoque"

describe("paginação do estoque", () => {
  it.each([
    [esquemaHistoricoEstoque, { insumoId: "insumo" }],
    [esquemaHistoricoProduto, { produtoId: "produto" }],
    [esquemaListaComprasRegistradas, {}],
    [esquemaListaEstoque, {}],
  ] as const)("usa 15 por padrão e aceita um limite válido", (schema, filtros) => {
    expect(schema.parse(filtros).limite).toBe(15)
    expect(schema.parse({ ...filtros, limite: "10" }).limite).toBe(10)
    expect(schema.safeParse({ ...filtros, limite: "0" }).success).toBe(false)
  })
})
