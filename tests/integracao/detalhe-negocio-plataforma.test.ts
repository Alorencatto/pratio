import { afterAll, beforeEach, expect, it, vi } from "vitest"

import { GET as GETNegocio } from "@/app/api/v1/plataforma/negocios/[id]/route"
import { GET as GETAuditoria } from "@/app/api/v1/plataforma/negocios/[id]/auditoria/route"
import { POST as POSTAssinatura } from "@/app/api/v1/plataforma/negocios/[id]/assinatura/route"
import { GET as GETPlanos } from "@/app/api/v1/plataforma/planos/route"
import { PATCH as PATCHPlano } from "@/app/api/v1/plataforma/planos/[id]/route"
import { env } from "@/lib/config/env"
import { paraDataDoBanco } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { exigirCriacaoNoPlano } from "@/lib/services/uso-do-plano"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ userId: "", superAdmin: false }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => false }))

const origin = () => new URL(env().APP_URL).origin
function get(path: string, id: string) {
  return GETNegocio(new Request(`${origin()}${path}`), { params: Promise.resolve({ id }) })
}
function getAudit(id: string) {
  return GETAuditoria(new Request(`${origin()}/api/v1/plataforma/negocios/${id}/auditoria`), { params: Promise.resolve({ id }) })
}
function post(id: string, corpo: unknown) {
  return POSTAssinatura(new Request(`${origin()}/api/v1/plataforma/negocios/${id}/assinatura`, {
    method: "POST",
    headers: { Origin: origin(), "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  }), { params: Promise.resolve({ id }) })
}

async function preparar() {
  const { tenant, user } = await criarTenantDeTeste("Detalhe plataforma")
  Object.assign(sessao, { userId: user.id, superAdmin: true })
  await prisma.user.update({ where: { id: user.id }, data: { superAdmin: true } })
  const gratis = await prisma.planoSaas.create({
    data: {
      codigo: "gratis", nome: "Grátis", precoMensalCentavos: 0, limitePedidosMes: 30, limiteProdutos: 15, limiteMembros: 1,
      limiteCreditosAssistenteMes: 50, modulosIncluidos: [],
    },
  })
  await prisma.planoSaas.create({
    data: {
      codigo: "essencial", nome: "Essencial", precoMensalCentavos: 3990, limitePedidosMes: 300, limiteProdutos: null, limiteMembros: 1,
      limiteCreditosAssistenteMes: 300, modulosIncluidos: ["ENTREGAS", "FINANCEIRO"],
    },
  })
  const pro = await prisma.planoSaas.create({
    data: {
      codigo: "pro", nome: "Pro", precoMensalCentavos: 9900, limitePedidosMes: null, limiteProdutos: null, limiteMembros: 5,
      limiteCreditosAssistenteMes: 1500,
      modulosIncluidos: ["NUTRICAO", "ENTREGAS", "ASSINATURAS", "ESTOQUE", "FINANCEIRO"],
    },
  })
  await prisma.assinaturaSaas.create({
    data: { tenantId: tenant.id, planoId: gratis.id, status: "ATIVA" },
  })
  await prisma.tenantModulo.createMany({
    data: [
      { tenantId: tenant.id, modulo: "FINANCEIRO", ativo: true },
      { tenantId: tenant.id, modulo: "ENTREGAS", ativo: false },
    ],
  })
  return { tenant, user, gratis, pro }
}

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

it("RF-010: detalhe do negócio exige superAdmin e expõe uso, módulos e saúde", async () => {
  const { tenant, user } = await preparar()
  sessao.superAdmin = false
  expect((await get(`/api/v1/plataforma/negocios/${tenant.id}`, tenant.id)).status).toBe(403)
  sessao.superAdmin = true
  const resposta = await get(`/api/v1/plataforma/negocios/${tenant.id}`, tenant.id)
  expect(resposta.status).toBe(200)
  const corpo = await resposta.json()
  expect(corpo.identidade).toMatchObject({ id: tenant.id, dono: user.email, slug: tenant.slug })
  expect(corpo.assinatura.plano.codigo).toBe("gratis")
  expect(corpo.uso.pedidos.estado).toBe("NORMAL")
  expect(corpo.modulos.comparacao.some((m: { modulo: string; diverge: boolean }) => m.modulo === "ENTREGAS" && m.diverge)).toBe(false)
  expect(corpo.saude).toMatchObject({ publicouCardapio: false, temProdutoComCusto: false })
  expect(corpo.creditos).toMatchObject({ usado: 0, limite: 50, restantes: 50, estado: "OK", itens: [] })
})

it("RF-010: detalhe lista consumo de créditos por mensagem vs cota do plano", async () => {
  const { tenant, user } = await preparar()
  await prisma.consumoCreditoAssistente.createMany({
    data: [
      { tenantId: tenant.id, userId: user.id, vinculoId: "v1", mensagemId: "m1", tipo: "MENSAGEM", creditos: 1 },
      { tenantId: tenant.id, userId: user.id, vinculoId: "v1", mensagemId: "m2", tipo: "FOTO_NOTA", creditos: 5 },
    ],
  })
  await prisma.mensagemAssistente.create({
    data: {
      tenantId: tenant.id, userId: user.id, vinculoId: "v1", canal: "TELEGRAM", chatId: "c1",
      mensagemId: "m2", interacaoId: "i1", direcao: "entrada", status: "ok", texto: "Foto da nota fiscal",
      ocorreuEm: new Date(),
    },
  })
  const corpo = await (await get(`/api/v1/plataforma/negocios/${tenant.id}`, tenant.id)).json()
  expect(corpo.creditos).toMatchObject({
    usado: 6, limite: 50, restantes: 44, estado: "OK", totalConsumos: 2,
  })
  expect(corpo.creditos.porTipo).toEqual(expect.arrayContaining([
    expect.objectContaining({ tipo: "MENSAGEM", creditos: 1, quantidade: 1 }),
    expect.objectContaining({ tipo: "FOTO_NOTA", creditos: 5, quantidade: 1 }),
  ]))
  expect(corpo.creditos.itens).toEqual(expect.arrayContaining([
    expect.objectContaining({ mensagemId: "m2", tipo: "FOTO_NOTA", creditos: 5, trecho: "Foto da nota fiscal", autor: user.email }),
    expect.objectContaining({ mensagemId: "m1", tipo: "MENSAGEM", creditos: 1 }),
  ]))
})

it("RF-010: admin troca para Pro, aplica override de pedidos e registra auditoria", async () => {
  const { tenant } = await preparar()
  expect((await post(tenant.id, { acao: "plano", codigo: "pro" })).status).toBe(200)
  expect(await prisma.assinaturaSaas.findUnique({ where: { tenantId: tenant.id }, include: { plano: true } }))
    .toMatchObject({ plano: { codigo: "pro" } })

  expect((await post(tenant.id, { acao: "limites", limitePedidosMesOverride: 1 })).status).toBe(200)
  const cliente = await prisma.cliente.create({
    data: { tenantId: tenant.id, nome: "Cliente teste", telefone: "11999999999" },
  })
  await prisma.pedido.create({
    data: {
      tenantId: tenant.id, clienteId: cliente.id, numero: 1, subtotalCentavos: 0, totalCentavos: 0,
      dataEntrega: paraDataDoBanco("2026-12-10"), publicToken: `tok-${tenant.id}-1`,
    },
  })
  const db = prismaDoTenant(tenant.id)
  await expect(db.$transaction((tx) => exigirCriacaoNoPlano(tx, tenant.id, "pedidos")))
    .rejects.toMatchObject({ code: "LIMITE_DE_PEDIDOS" })

  const auditoria = await (await getAudit(tenant.id)).json()
  expect(auditoria.itens.some((i: { acao: string }) => i.acao === "ALTERAR_ASSINATURA_PLATAFORMA")).toBe(true)
  expect(auditoria.itens.some((i: { acao: string }) => i.acao === "ALTERAR_LIMITES_PLATAFORMA")).toBe(true)
})

it("RF-010: aplica módulos do plano e edita catálogo de planos", async () => {
  const { tenant, pro } = await preparar()
  await post(tenant.id, { acao: "plano", codigo: "pro" })
  expect((await post(tenant.id, { acao: "aplicarModulosDoPlano" })).status).toBe(200)
  const ativos = await prisma.tenantModulo.findMany({ where: { tenantId: tenant.id, ativo: true } })
  expect(ativos.map((m) => m.modulo).sort()).toEqual(["ASSINATURAS", "ENTREGAS", "ESTOQUE", "FINANCEIRO", "NUTRICAO"])

  const lista = await GETPlanos(new Request(`${origin()}/api/v1/plataforma/planos`), { params: Promise.resolve({}) })
  expect(lista.status).toBe(200)
  expect((await lista.json()).itens).toHaveLength(3)

  const patch = await PATCHPlano(new Request(`${origin()}/api/v1/plataforma/planos/${pro.id}`, {
    method: "PATCH",
    headers: { Origin: origin(), "Content-Type": "application/json" },
    body: JSON.stringify({ nome: "Pro Plus", precoMensalCentavos: 10900, limiteMembros: 8 }),
  }), { params: Promise.resolve({ id: pro.id }) })
  expect(patch.status).toBe(200)
  expect(await patch.json()).toMatchObject({ nome: "Pro Plus", precoMensalCentavos: 10900, limiteMembros: 8 })
})
