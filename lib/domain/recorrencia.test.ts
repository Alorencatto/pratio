import { describe, expect, it } from "vitest"
import { prazoLimite } from "./cardapio"
import {
  avisoDePrazoPerdido,
  primeiraOcorrenciaGeravel,
  proximaDataRecorrente,
  textoDoPrazoDeCriacao,
} from "./recorrencia"

const negocio = { timezone: "America/Sao_Paulo", horarioCorte: null, antecedenciaMinimaHoras: 12 }

describe("proximaDataRecorrente", () => {
  it("respeita a âncora quinzenal e os dias selecionados", () => {
    expect(proximaDataRecorrente({ inicio: "2026-12-07", frequencia: "QUINZENAL", diasSemana: [1, 3], depoisDe: "2026-12-09" })).toBe("2026-12-21")
  })

  it("ajusta o dia mensal ao fim do mês sem mudar a âncora", () => {
    expect(proximaDataRecorrente({ inicio: "2026-01-31", frequencia: "MENSAL", diasSemana: [], depoisDe: "2026-02-28" })).toBe("2026-03-31")
  })

  it("avança a semana seguinte a partir do dia informado", () => {
    expect(proximaDataRecorrente({ inicio: "2026-12-07", frequencia: "SEMANAL", diasSemana: [1], depoisDe: "2026-12-07" })).toBe("2026-12-14")
  })

  it("atravessa a virada do ano", () => {
    expect(proximaDataRecorrente({ inicio: "2026-12-28", frequencia: "SEMANAL", diasSemana: [1], depoisDe: "2026-12-28" })).toBe("2027-01-04")
  })

  it("respeita início no futuro", () => {
    expect(proximaDataRecorrente({ inicio: "2027-01-11", frequencia: "SEMANAL", diasSemana: [1], depoisDe: "2026-12-19" })).toBe("2027-01-11")
  })

  it("não depende do fuso do processo para a data civil", () => {
    const anterior = process.env.TZ
    process.env.TZ = "Pacific/Honolulu"
    try {
      expect(proximaDataRecorrente({ inicio: "2026-12-31", frequencia: "MENSAL", diasSemana: [], depoisDe: "2026-12-31" })).toBe("2027-01-31")
    } finally {
      process.env.TZ = anterior
    }
  })
})

describe("primeiraOcorrenciaGeravel", () => {
  it("pula a ocorrência cujo prazo já passou e aponta a seguinte", () => {
    const prazo = prazoLimite("2026-12-09", negocio, { corteEm: null })
    const depoisDoPrazo = new Date(prazo.getTime() + 60_000)
    expect(primeiraOcorrenciaGeravel(
      { inicio: "2026-12-07", frequencia: "SEMANAL", diasSemana: [3], fim: null },
      "2026-12-08",
      negocio,
      depoisDoPrazo,
    )).toEqual({ data: "2026-12-16", perdida: "2026-12-09" })
  })

  it("mantém a ocorrência quando o prazo ainda está aberto", () => {
    const prazo = prazoLimite("2026-12-09", negocio, { corteEm: null })
    expect(primeiraOcorrenciaGeravel(
      { inicio: "2026-12-07", frequencia: "SEMANAL", diasSemana: [3], fim: null },
      "2026-12-07",
      negocio,
      new Date(prazo.getTime() - 60_000),
    )).toEqual({ data: "2026-12-09", perdida: null })
  })

  it("usa o fuso do negócio no prazo de corte", () => {
    const saoPaulo = prazoLimite("2026-12-09", negocio, { corteEm: null })
    const manaus = prazoLimite("2026-12-09", { ...negocio, timezone: "America/Manaus" }, { corteEm: null })
    expect(manaus.getTime() - saoPaulo.getTime()).toBe(60 * 60 * 1000)
  })
})

describe("textos da recorrência", () => {
  it("explica quando o pedido pendente será criado", () => {
    expect(textoDoPrazoDeCriacao("2026-12-09", negocio)).toBe(
      "O pedido será criado automaticamente até 08/12 às 12:00 e entra como pendente.",
    )
  })

  it("avisa a primeira data válida depois do prazo perdido", () => {
    expect(avisoDePrazoPerdido("2026-12-09", "2026-12-16")).toBe(
      "A entrega de 09/12/2026 já passou do prazo; a primeira será 16/12/2026.",
    )
  })
})
