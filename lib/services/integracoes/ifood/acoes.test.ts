import { expect, it } from "vitest"

import { segundosRestantesParaConfirmarIfood } from "@/lib/domain/status-ifood"

it("conta o prazo de 8 minutos para confirmar", () => {
  const criado = new Date("2026-12-12T12:00:00.000Z")
  expect(segundosRestantesParaConfirmarIfood(criado, new Date("2026-12-12T12:00:00.000Z"))).toBe(480)
  expect(segundosRestantesParaConfirmarIfood(criado, new Date("2026-12-12T12:07:00.000Z"))).toBe(60)
  expect(segundosRestantesParaConfirmarIfood(criado, new Date("2026-12-12T12:10:00.000Z"))).toBe(0)
})
