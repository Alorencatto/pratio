import { afterAll, beforeEach, expect, it, vi } from "vitest"

import { DELETE } from "@/app/api/v1/clientes/[id]/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

const sessao = vi.hoisted(() => ({ tenantId: "", papel: "DONO", userId: "" }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

it("RF-703: anonimiza sem apagar os valores de pedidos e protege clientes de outros negócios", async () => {
  const c = await montarCenarioDeProducao("Privacidade")
  const outro = await criarTenantDeTeste()
  const pedido = await c.pedido(1, 3, "CONFIRMADO")
  const db = prismaDoTenant(c.tenant.id)
  await db.cliente.update({ where: { id: c.cliente.id }, data: {
    email: "cliente@teste.local", observacoes: "Dado a remover", aceitaMarketing: true, consentimentoLgpdEm: new Date(),
  } })
  await db.clienteEndereco.create({ data: {
    tenantId: c.tenant.id, clienteId: c.cliente.id, logradouro: "Rua Privada", bairro: "Centro", cidade: "São Paulo", uf: "SP",
  } })
  const anterior = await db.pedido.update({ where: { id: pedido.id }, data: {
    observacoes: "Instrução privada", enderecoEntrega: { logradouro: "Rua Privada" },
  } })
  const origin = new URL(env().APP_URL).origin
  const anonimizar = () => DELETE(new Request(`${origin}/api/v1/clientes/${c.cliente.id}`, { method: "DELETE", headers: { Origin: origin } }), {
    params: Promise.resolve({ id: c.cliente.id }),
  })

  Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id, papel: "DONO" })
  expect((await anonimizar()).status).toBe(404)
  Object.assign(sessao, { tenantId: c.tenant.id, userId: c.user.id, papel: "ATENDENTE" })
  expect((await anonimizar()).status).toBe(403)
  sessao.papel = "DONO"
  expect((await anonimizar()).status).toBe(409)
  await db.pedido.update({ where: { id: pedido.id }, data: { status: "ENTREGUE" } })
  expect((await anonimizar()).status).toBe(200)
  expect((await anonimizar()).status).toBe(200)
  expect(await db.auditLog.count({ where: { entidadeId: c.cliente.id, acao: "ANONIMIZAR_CLIENTE" } })).toBe(1)
  expect(await db.cliente.findUniqueOrThrow({ where: { id: c.cliente.id } })).toMatchObject({
    nome: "Cliente anonimizado", email: null, observacoes: null, ativo: false, aceitaMarketing: false, consentimentoLgpdEm: null,
  })
  expect(await db.clienteEndereco.count({ where: { clienteId: c.cliente.id } })).toBe(0)
  const depois = await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })
  expect(depois).toMatchObject({ totalCentavos: anterior.totalCentavos, custoTotalCentavos: anterior.custoTotalCentavos, observacoes: null, enderecoEntrega: null })
  expect(depois.publicToken).not.toBe(anterior.publicToken)
})
