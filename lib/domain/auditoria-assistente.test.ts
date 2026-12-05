import { expect, it } from "vitest"

import { limiteDeRetencaoDoTexto, textoAuditavel } from "./auditoria-assistente"

const agora = Date.UTC(2026, 11, 5)

it("mantém o texto recente e descarta o texto no limite de 90 dias", () => {
  const limite = limiteDeRetencaoDoTexto(agora)
  expect(limite.toISOString()).toBe("2026-09-06T00:00:00.000Z")
  expect(textoAuditavel("Olá", limite, agora)).toBeNull()
  expect(textoAuditavel("Olá", new Date(limite.getTime() + 1), agora)).toBe("Olá")
})

it("descarta comandos que contêm o código de vínculo", () => {
  expect(textoAuditavel("/start@PratioBot 123456", new Date(agora), agora)).toBeNull()
  expect(textoAuditavel("/start", new Date(agora), agora)).toBe("/start")
})
