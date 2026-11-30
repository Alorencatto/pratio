import { describe, expect, it } from "vitest"
import { linkWhatsApp, renderizarMensagem } from "./mensagem"
describe("mensagem de pedido - RF-406", () => { it("formata mensagem e remove sentença de link indisponível", () => { expect(renderizarMensagem("Oi {{cliente}}! Total {{total}}. Acompanhe: {{link}}", { cliente: "Ana", numero: 2, negocio: "Doce", total: 7325 })).toBe("Oi Ana! Total R$ 73,25."); expect(linkWhatsApp("+5511999990001", "Oi Ana")).toBe("https://wa.me/5511999990001?text=Oi%20Ana") }) })
