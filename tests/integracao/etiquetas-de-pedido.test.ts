import { randomUUID } from "node:crypto"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as individual } from "@/app/api/v1/pedidos/[id]/etiqueta-pdf/route"
import { GET as lote } from "@/app/api/v1/pedidos/etiquetas-pdf/route"
import { obterContexto, type ContextoTenant } from "@/lib/auth/contexto"
import { hojeNoFuso, paraDataDoBanco, somarDias } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

vi.mock(import("@/lib/auth/contexto"), async (importar) => ({
  ...await importar(),
  obterContexto: vi.fn(),
}))

const url = "http://localhost:3000/api/v1/pedidos"
const imprimir = (id: string) => individual(new Request(`${url}/${id}/etiqueta-pdf`), { params: Promise.resolve({ id }) })
const imprimirLote = (consulta = "") => lote(new Request(`${url}/etiquetas-pdf?${consulta}`), { params: Promise.resolve({}) })

async function preparar(nome: string) {
  const { tenant, user } = await criarTenantDeTeste(nome)
  const db = prismaDoTenant(tenant.id)
  const cliente = await db.cliente.create({ data: { tenantId: tenant.id, nome: "Ana", telefone: "+5511999990001" } })
  const hoje = hojeNoFuso(tenant.timezone)
  const contexto: ContextoTenant = {
    userId: user.id, nome: user.nome, email: user.email, tenantId: tenant.id,
    papel: "DONO", modulos: [], sessaoId: "teste", superAdmin: false, emailVerificado: true,
  }
  const dados = (numero: number) => ({
    tenantId: tenant.id, clienteId: cliente.id, numero, publicToken: randomUUID(),
    dataEntrega: paraDataDoBanco(hoje), subtotalCentavos: 1500, totalCentavos: 1500,
  })
  return { db, dados, contexto, hoje }
}

describe("RF-506 · etiquetas com isolamento no banco", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("oculta pedidos de outro tenant nos dois endpoints, mesmo com tenantId na URL", async () => {
    const a = await preparar("A")
    const b = await preparar("B")
    const pedido = await a.db.pedido.create({ data: a.dados(42) })
    vi.mocked(obterContexto).mockResolvedValue(b.contexto)
    expect((await imprimir(pedido.id)).status).toBe(404)
    expect((await imprimirLote(`tenantId=${a.contexto.tenantId}&data=${a.hoje}`)).status).toBe(404)
  })

  it("ordena por janela e rota, exclui cancelados e aplica o limite do lote", async () => {
    const { db, dados, contexto } = await preparar("A")
    vi.mocked(obterContexto).mockResolvedValue(contexto)
    const entrega = (numero: number, janelaInicio: string, ordemRota: number) => db.pedido.create({
      data: { ...dados(numero), janelaInicio, tipoEntrega: "ENTREGA", entrega: { create: { tenantId: contexto.tenantId, ordemRota } } },
    })
    await entrega(70, "11:00", 2)
    await entrega(71, "11:00", 1)
    await entrega(72, "12:00", 1)
    const cancelado = await db.pedido.create({ data: { ...dados(73), status: "CANCELADO" } })
    expect((await imprimir(cancelado.id)).status).toBe(404)
    const resposta = await imprimirLote("formato=a4")
    expect(resposta.status).toBe(200)
    const pdf = Buffer.from(await resposta.arrayBuffer()).toString("latin1")
    expect(pdf.match(/Pedido #\d+/g)).toEqual(["Pedido #71", "Pedido #70", "Pedido #72"])

    await db.pedido.createMany({ data: Array.from({ length: 98 }, (_, i) => dados(i + 100)) })
    const excesso = await imprimirLote()
    expect(excesso.status).toBe(422)
    expect(await excesso.json()).toMatchObject({
      code: "LIMITE_ETIQUETAS",
      error: expect.stringContaining("Filtre os pedidos"),
    })
    expect((await imprimirLote("tipoEntrega=ENTREGA")).status).toBe(200)
  })

  it("entregador só imprime entregas atribuídas a ele na data de hoje", async () => {
    const { db, dados, contexto, hoje } = await preparar("A")
    const membro = await db.membership.update({
      where: { userId_tenantId: { userId: contexto.userId, tenantId: contexto.tenantId } },
      data: { papel: "ENTREGADOR" },
    })
    vi.mocked(obterContexto).mockResolvedValue({ ...contexto, papel: "ENTREGADOR" })
    const atribuicao = { create: { tenantId: contexto.tenantId, entregadorMembershipId: membro.id } }
    const atribuida = await db.pedido.create({ data: { ...dados(42), tipoEntrega: "ENTREGA", entrega: atribuicao } })
    const solta = await db.pedido.create({ data: { ...dados(43), tipoEntrega: "ENTREGA" } })
    const amanha = somarDias(hoje, 1)
    const futura = await db.pedido.create({
      data: { ...dados(44), tipoEntrega: "ENTREGA", dataEntrega: paraDataDoBanco(amanha), entrega: atribuicao },
    })
    expect((await imprimir(atribuida.id)).status).toBe(200)
    expect((await imprimir(solta.id)).status).toBe(404)
    expect((await imprimir(futura.id)).status).toBe(404)
    expect((await imprimirLote(`data=${amanha}`)).status).toBe(404)
    const pdf = Buffer.from(await (await imprimirLote()).arrayBuffer()).toString("latin1")
    expect(pdf.match(/Pedido #\d+/g)).toEqual(["Pedido #42"])
  })
})
