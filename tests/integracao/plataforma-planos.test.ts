import { afterAll, beforeEach, expect, it, vi } from "vitest"

import { GET as GETPlanos } from "@/app/api/v1/plataforma/planos/route"
import { PATCH as PATCHPlano } from "@/app/api/v1/plataforma/planos/[codigo]/route"
import { POST as POSTAssinatura } from "@/app/api/v1/plataforma/negocios/[id]/assinatura/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ userId: "", superAdmin: false }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => false }))

function requisicao(method: string, path: string, dados?: unknown) {
  const origin = new URL(env().APP_URL).origin
  return new Request(new URL(path, origin), {
    method,
    headers: { Origin: origin, "content-type": "application/json" },
    body: dados === undefined ? undefined : JSON.stringify(dados),
  })
}

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

it("RF-010: admin lista e edita planos e troca o plano do negócio (inclui Pro)", async () => {
  const { tenant, user } = await criarTenantDeTeste("Plano Admin")
  Object.assign(sessao, { userId: user.id, superAdmin: false })

  await prisma.planoSaas.createMany({
    data: [
      { codigo: "gratis", nome: "Grátis", precoMensalCentavos: 0, limiteCreditosAssistenteMes: 50, modulosIncluidos: [] },
      { codigo: "essencial", nome: "Essencial", precoMensalCentavos: 3990, limiteCreditosAssistenteMes: 300, modulosIncluidos: ["ENTREGAS"] },
      { codigo: "pro", nome: "Pro", precoMensalCentavos: 9900, limiteCreditosAssistenteMes: 1500, modulosIncluidos: ["ESTOQUE"] },
    ],
  })
  const gratis = await prisma.planoSaas.findUniqueOrThrow({ where: { codigo: "gratis" } })
  await prisma.assinaturaSaas.create({
    data: { tenantId: tenant.id, planoId: gratis.id, status: "ATIVA" },
  })

  expect((await GETPlanos(requisicao("GET", "/api/v1/plataforma/planos"), { params: Promise.resolve({}) })).status).toBe(403)
  sessao.superAdmin = true

  const listagem = await GETPlanos(requisicao("GET", "/api/v1/plataforma/planos"), { params: Promise.resolve({}) })
  expect(listagem.status).toBe(200)
  const { itens } = await listagem.json() as { itens: { codigo: string; negocios: number }[] }
  expect(itens.map((p) => p.codigo).sort()).toEqual(["essencial", "gratis", "pro"])
  expect(itens.find((p) => p.codigo === "gratis")?.negocios).toBe(1)

  const editar = await PATCHPlano(
    requisicao("PATCH", "/api/v1/plataforma/planos/gratis", {
      limiteCreditosAssistenteMes: 8,
      limitePedidosMes: 12,
      modulosIncluidos: [],
    }),
    { params: Promise.resolve({ codigo: "gratis" }) },
  )
  expect(editar.status).toBe(200)
  await expect(editar.json()).resolves.toMatchObject({
    codigo: "gratis",
    limiteCreditosAssistenteMes: 8,
    limitePedidosMes: 12,
  })
  expect(await prisma.planoSaas.findUnique({ where: { codigo: "gratis" } }))
    .toMatchObject({ limiteCreditosAssistenteMes: 8, limitePedidosMes: 12 })

  const trocar = await POSTAssinatura(
    requisicao("POST", `/api/v1/plataforma/negocios/${tenant.id}/assinatura`, {
      acao: "plano",
      codigo: "pro",
    }),
    { params: Promise.resolve({ id: tenant.id }) },
  )
  expect(trocar.status).toBe(200)
  const pro = await prisma.planoSaas.findUniqueOrThrow({ where: { codigo: "pro" } })
  expect(await prisma.assinaturaSaas.findUnique({ where: { tenantId: tenant.id } }))
    .toMatchObject({ planoId: pro.id })
  expect(await prisma.auditLog.findFirst({
    where: { tenantId: tenant.id, acao: "ALTERAR_ASSINATURA_PLATAFORMA" },
  })).toMatchObject({ userId: user.id, depois: expect.objectContaining({ plano: "pro" }) })
})
