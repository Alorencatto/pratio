import { expect, it } from "vitest"

import { compararModulosComPlano, estadoDosModulosDoPlano } from "./modulos"

it("RF-010: compara módulos ativos do tenant com os inclusos no plano", () => {
  const comparacao = compararModulosComPlano(["ENTREGAS", "FINANCEIRO"], ["ENTREGAS", "FINANCEIRO", "ESTOQUE"])
  expect(comparacao.find((c) => c.modulo === "ENTREGAS")).toMatchObject({ ativoNoTenant: true, incluidoNoPlano: true, diverge: false })
  expect(comparacao.find((c) => c.modulo === "ESTOQUE")).toMatchObject({ ativoNoTenant: false, incluidoNoPlano: true, diverge: true })
  expect(comparacao.find((c) => c.modulo === "NUTRICAO")).toMatchObject({ ativoNoTenant: false, incluidoNoPlano: false, diverge: false })
})

it("RF-010: estadoDosModulosDoPlano liga só os inclusos", () => {
  expect(estadoDosModulosDoPlano(["ENTREGAS", "FINANCEIRO"])).toMatchObject({
    ENTREGAS: true, FINANCEIRO: true, NUTRICAO: false, ASSINATURAS: false, ESTOQUE: false,
  })
})
