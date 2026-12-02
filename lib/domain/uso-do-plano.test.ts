import { expect, it } from "vitest"

import { estadoDoLimite, intervaloDoMesCivil } from "./uso-do-plano"

it("RF-007: calcula a virada de mês no fuso do negócio", () => {
  const fuso = "America/Sao_Paulo"
  expect(intervaloDoMesCivil(new Date("2026-12-01T02:59:59.999Z"), fuso)).toEqual({
    gte: new Date("2026-11-01T03:00:00Z"), lt: new Date("2026-12-01T03:00:00Z"),
  })
  expect(intervaloDoMesCivil(new Date("2026-12-01T03:00:00Z"), fuso).gte.toISOString()).toBe("2026-12-01T03:00:00.000Z")
})

it("RF-007: avisa a partir de 80% e identifica 100% inclusive após downgrade", () => {
  for (const [usado, estado] of [[79, "NORMAL"], [80, "AVISO"], [99, "AVISO"], [100, "ATINGIDO"], [101, "ATINGIDO"]] as const) {
    expect(estadoDoLimite(usado, 100).estado).toBe(estado)
  }
  expect(estadoDoLimite(999, null).estado).toBe("ILIMITADO")
})
