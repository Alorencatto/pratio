import { createHmac } from "node:crypto"
import { expect, it } from "vitest"

import { validarAssinatura } from "./assinatura"

const secret = "segredo-de-teste-ifood-hmac"
const corpo = '{"id":"evt-1","fullCode":"PLACED"}'

it("aceita assinatura válida e rejeita inválida ou body alterado", () => {
  const hex = createHmac("sha256", secret).update(corpo, "utf8").digest("hex")
  expect(validarAssinatura(corpo, hex, secret)).toBe(true)
  expect(validarAssinatura(corpo, `sha256=${hex}`, secret)).toBe(true)
  expect(validarAssinatura(corpo, "00".repeat(32), secret)).toBe(false)
  expect(validarAssinatura(corpo + " ", hex, secret)).toBe(false)
  expect(validarAssinatura(corpo, null, secret)).toBe(false)
})
