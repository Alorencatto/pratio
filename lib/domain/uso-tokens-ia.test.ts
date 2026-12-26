import { describe, expect, it } from "vitest"

import {
  agruparExecucoesUsoIA,
  calcularTotaisUsoIA,
  formatarTotaisUsoIA,
  linhasUsoPipelineColetaIA,
  resumirEtapasPipelineColetaIA,
  resumirUsoIA,
  type MedicaoUsoIA,
  type RegistroUsoTokensIA,
} from "./uso-tokens-ia"

const chamada = (override: Partial<RegistroUsoTokensIA> = {}): RegistroUsoTokensIA => ({
  execucaoId: "exec-1",
  origem: "CLI_COLETA",
  etapa: "PRE_ANALISE",
  provedor: "openrouter",
  modelo: "openrouter/free",
  tokensEntrada: 100,
  tokensSaida: 20,
  custoCentavos: 0,
  latenciaMs: 500,
  criadoEm: new Date("2026-12-22T10:00:00.000Z"),
  ...override,
})

describe("uso de tokens de IA", () => {
  it("soma chamadas, tokens, custo e latência", () => {
    const totais = calcularTotaisUsoIA([
      chamada(),
      chamada({ etapa: "EXTRACAO_CRAWLER", tokensEntrada: 900, tokensSaida: 300, custoCentavos: 2, latenciaMs: 700 }),
    ])
    expect(totais).toEqual({
      chamadas: 2,
      tokensEntrada: 1000,
      tokensSaida: 320,
      tokensTotal: 1320,
      custoCentavos: 2,
      latenciaMs: 1200,
    })
  })

  it("agrupa por etapa e por modelo e ordena pelo total de tokens", () => {
    const resumo = resumirUsoIA([
      chamada(),
      chamada({ etapa: "POS_PROCESSAMENTO", modelo: "google/gemma:free", tokensEntrada: 500, tokensSaida: 50 }),
      chamada({ etapa: "POS_PROCESSAMENTO", modelo: "openrouter/free", tokensEntrada: 200, tokensSaida: 20 }),
    ])
    expect(resumo.porEtapa.map(({ chave, tokensTotal }) => ({ chave, tokensTotal }))).toEqual([
      { chave: "POS_PROCESSAMENTO", tokensTotal: 770 },
      { chave: "PRE_ANALISE", tokensTotal: 120 },
    ])
    expect(resumo.porModelo.map(({ chave, chamadas }) => ({ chave, chamadas }))).toEqual([
      { chave: "google/gemma:free", chamadas: 1 },
      { chave: "openrouter/free", chamadas: 2 },
    ])
  })

  it("agrupa por execução com início, fim, etapas e modelos distintos", () => {
    const execucoes = agruparExecucoesUsoIA([
      chamada({ criadoEm: new Date("2026-12-22T10:00:00.000Z") }),
      chamada({
        execucaoId: "exec-2",
        origem: "CLI_ANALISE",
        etapa: "POS_PROCESSAMENTO",
        modelo: "google/gemma:free",
        tokensEntrada: 300,
        tokensSaida: 30,
        criadoEm: new Date("2026-12-22T11:00:00.000Z"),
      }),
      chamada({ etapa: "POS_PROCESSAMENTO", criadoEm: new Date("2026-12-22T10:01:00.000Z") }),
    ])
    expect(execucoes).toHaveLength(2)
    expect(execucoes[0]).toMatchObject({
      execucaoId: "exec-1",
      origem: "CLI_COLETA",
      chamadas: 2,
      tokensTotal: 240,
      etapas: ["PRE_ANALISE", "POS_PROCESSAMENTO"],
    })
    expect(execucoes[0]?.inicioEm.toISOString()).toBe("2026-12-22T10:00:00.000Z")
    expect(execucoes[0]?.fimEm.toISOString()).toBe("2026-12-22T10:01:00.000Z")
  })

  it("formata totais em pt-BR com separador de milhar", () => {
    const texto = formatarTotaisUsoIA({
      chamadas: 2,
      tokensEntrada: 1000,
      tokensSaida: 320,
      tokensTotal: 1320,
      custoCentavos: 0,
      latenciaMs: 1200,
    })
    expect(texto).toContain("2 chamada(s)")
    expect(texto).toContain("1.000 entrada")
    expect(texto).toContain("1.320 tokens")
    expect(texto).toMatch(/R\$\s?0,00/)
  })

  it("não altera os registros ao receber tipo mínimo de medição", () => {
    const medicao: MedicaoUsoIA = {
      etapa: "PRE_ANALISE",
      provedor: "openrouter",
      modelo: "openrouter/free",
      tokensEntrada: 1,
      tokensSaida: 2,
      custoCentavos: 0,
      latenciaMs: 3,
    }
    expect(calcularTotaisUsoIA([medicao]).tokensTotal).toBe(3)
  })

  it("usa o total do provedor quando ele supera entrada + saída", () => {
    expect(calcularTotaisUsoIA([
      chamada({ tokensEntrada: 10, tokensSaida: 5, tokensTotal: 20 }),
    ]).tokensTotal).toBe(20)
  })

  it("resume o pipeline da coleta na ordem das etapas, inclusive as sem chamada", () => {
    const etapas = resumirEtapasPipelineColetaIA([
      chamada({ etapa: "POS_PROCESSAMENTO", tokensEntrada: 500, tokensSaida: 50 }),
      chamada(),
    ])
    expect(etapas.map(({ chave, tokensTotal, chamadas }) => ({ chave, tokensTotal, chamadas }))).toEqual([
      { chave: "PRE_ANALISE", tokensTotal: 120, chamadas: 1 },
      { chave: "EXTRACAO_CRAWLER", tokensTotal: 0, chamadas: 0 },
      { chave: "POS_PROCESSAMENTO", tokensTotal: 550, chamadas: 1 },
    ])
    const linhas = linhasUsoPipelineColetaIA("exec-cli", [
      chamada(),
      chamada({ etapa: "EXTRACAO_CRAWLER", tokensEntrada: 900, tokensSaida: 300 }),
    ])
    expect(linhas[0]).toBe("Uso de IA por etapa do pipeline (execução exec-cli)")
    expect(linhas[1]).toContain("1. Pré-análise (PRE_ANALISE)")
    expect(linhas[2]).toContain("1.200 tokens")
    expect(linhas[3]).toContain("3. Pós-processamento (POS_PROCESSAMENTO)")
    expect(linhas.at(-1)).toContain("1.320 tokens")
  })
})
