import { describe, expect, it } from "vitest"
import { esquemaConfigFinanceira } from "@/lib/schemas/config-financeira"

const dados = { margemPadraoPercent: 40, taxaPixPercent: 2, taxaCartaoPercent: 3.5, impostoPercent: 5, custoHoraMaoDeObraCentavos: 2000, volumeMensalEstimado: 100, arredondamentoPreco: "NENHUM" }
describe("schema financeiro RF-206", () => {
  it("valida configuração dentro do limite", () => { expect(esquemaConfigFinanceira.safeParse(dados).success).toBe(true) })
  it("valida margem + maior taxa + imposto abaixo de 100%", () => { expect(esquemaConfigFinanceira.safeParse({ ...dados, margemPadraoPercent: 92 }).success).toBe(false) })
  it("valida o limite de desconto da S4", () => { expect(esquemaConfigFinanceira.safeParse({ ...dados, limiteDescontoPercent: 0 }).success).toBe(true); expect(esquemaConfigFinanceira.safeParse({ ...dados, limiteDescontoPercent: 100.01 }).success).toBe(false) })
})
