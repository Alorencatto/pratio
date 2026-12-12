import { expect, it } from "vitest"

import { deveAplicarStatusIfood, segundosRestantesParaConfirmarIfood, statusDoEventoIfood } from "./status-ifood"

it("mapeia códigos e nomes de evento iFood", () => {
  expect(statusDoEventoIfood("PLACED")).toBe("PENDENTE")
  expect(statusDoEventoIfood("CFM")).toBe("CONFIRMADO")
  expect(statusDoEventoIfood("READY_TO_PICKUP")).toBe("PRONTO")
  expect(statusDoEventoIfood("CANCELLATION_REQUEST_FAILED")).toBeNull()
  expect(statusDoEventoIfood("DESCONHECIDO")).toBeUndefined()
})

it("não regride status, exceto cancelamento", () => {
  expect(deveAplicarStatusIfood("PENDENTE", "CONFIRMADO")).toBe(true)
  expect(deveAplicarStatusIfood("PRONTO", "CONFIRMADO")).toBe(false)
  expect(deveAplicarStatusIfood("PRONTO", "CANCELADO")).toBe(true)
  expect(deveAplicarStatusIfood("CANCELADO", "ENTREGUE")).toBe(false)
})

it("conta o prazo de confirmação de 8 minutos", () => {
  const criado = new Date("2026-12-12T12:00:00.000Z")
  expect(segundosRestantesParaConfirmarIfood(criado, new Date("2026-12-12T12:07:00.000Z"))).toBe(60)
})
