import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { prisma } from "@/lib/prisma"
import { esquemaCliente } from "@/lib/schemas/cliente"
import { criarCliente, listarClientes } from "@/lib/services/clientes"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("clientes RF-701 (S4 mínimo)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)
  it("normaliza telefone, busca por nome/telefone, pagina e mantém tenant isolado", async () => {
    const a = (await criarTenantDeTeste("Clientes A")).tenant, b = (await criarTenantDeTeste("Clientes B")).tenant
    const cliente = await criarCliente(a.id, esquemaCliente.parse({ nome: "Ana Lima", telefone: "+55 (11) 99999-0001" }))
    await criarCliente(b.id, esquemaCliente.parse({ nome: "Bruno", telefone: "(21) 98888-0002" }))
    expect(cliente.telefone).toBe("+5511999990001")
    expect((await listarClientes(a.id, { busca: "ana", limite: 10 })).itens).toHaveLength(1)
    expect((await listarClientes(a.id, { busca: "999990001", limite: 10 })).itens).toHaveLength(1)
    expect((await listarClientes(b.id, { busca: "Ana", limite: 10 })).itens).toHaveLength(0)
    await expect(criarCliente(a.id, esquemaCliente.parse({ nome: "Outra Ana", telefone: "11999990001" }))).rejects.toMatchObject({ code: "TELEFONE_EM_USO", status: 409, details: [{ clienteId: cliente.id }] })
  })
})
