import { describe, expect, it } from "vitest"
import Decimal from "decimal.js"

import { calcularDivergenciasDeEstoque, MOTIVO_SALDO_NAO_REGISTRADO } from "./divergencia-estoque"

describe("divergencia-estoque (#196)", () => {
  it("lista só insumos sem saldo suficiente e calcula a falta", () => {
    const divergencias = calcularDivergenciasDeEstoque(
      [
        { insumoId: "farinha", nome: "Farinha", unidade: "G", baixa: new Decimal("500") },
        { insumoId: "caixa", nome: "Caixa", unidade: "UN", baixa: new Decimal("2") },
        { insumoId: "leite", nome: "Leite", unidade: "ML", baixa: new Decimal("100") },
      ],
      new Map([
        ["farinha", "200"],
        ["caixa", "5"],
        ["leite", "100"],
      ]),
    )

    expect(divergencias).toEqual([
      {
        insumoId: "farinha",
        nome: "Farinha",
        unidade: "G",
        necessario: "500.000",
        disponivel: "200.000",
        falta: "300.000",
      },
    ])
    expect(MOTIVO_SALDO_NAO_REGISTRADO).toBe("Saldo não registrado")
  })

  it("trata saldo ausente como zero", () => {
    expect(
      calcularDivergenciasDeEstoque(
        [{ insumoId: "a", nome: "A", unidade: "UN", baixa: new Decimal("1") }],
        new Map(),
      ),
    ).toEqual([
      {
        insumoId: "a",
        nome: "A",
        unidade: "UN",
        necessario: "1",
        disponivel: "0",
        falta: "1",
      },
    ])
  })
})
