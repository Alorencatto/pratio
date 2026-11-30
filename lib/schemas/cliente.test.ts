import { describe, expect, it } from "vitest"
import { esquemaCliente } from "./cliente"
describe("cliente mínimo - RF-701", () => { it("normaliza telefone e valida nome/DDD", () => { expect(esquemaCliente.parse({ nome: "Ana Lima", telefone: "(11) 99999-0001" }).telefone).toBe("+5511999990001"); expect(esquemaCliente.safeParse({ nome: "A", telefone: "123" }).success).toBe(false) }) })
