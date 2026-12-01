import { describe, expect, it } from "vitest"

import { sanitizarEventoSentry } from "./sentry-opcoes"

describe("sanitizarEventoSentry (#29)", () => {
  it("remove cookies, headers, body e PII de user/extra antes de enviar ao Sentry", () => {
    const evento = sanitizarEventoSentry({
      user: { id: "hash-123", email: "ana@pratio.local", username: "Ana" },
      request: {
        cookies: { pratio_acesso: "jwt" },
        headers: { authorization: "Bearer 123" },
        data: { telefone: "+5511999999999" },
        query_string: "token=abc",
      },
      extra: { email: "cli@teste.com", operacao: "checkout" },
      tags: { tenantHash: "abc123def456" },
    })

    expect(evento.user).toEqual({ id: "hash-123" })
    expect(evento.request?.cookies).toBeUndefined()
    expect(evento.request?.headers).toBeUndefined()
    expect(evento.request?.data).toBeUndefined()
    expect(evento.request?.query_string).toBeUndefined()
    expect(evento.extra?.email).toBe("[redigido]")
    expect(evento.extra?.operacao).toBe("checkout")
    expect(evento.tags?.tenantHash).toBe("abc123def456")
  })
})
