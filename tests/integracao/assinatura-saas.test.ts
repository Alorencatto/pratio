import { afterAll, beforeEach, expect, it, vi } from "vitest"

import { GET } from "@/app/api/v1/assinatura/route"
import { POST as POSTWebhook } from "@/app/api/webhooks/pagamentos/route"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { obterAssinaturaSaas, trocarPlanoSaas } from "@/lib/services/assinatura-saas"
import { cadastrar } from "@/lib/services/plataforma/cadastro"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", papel: "DONO" }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

it("RF-006: cadastra trial de 14 dias e muda para Grátis uma única vez preservando os dados", async () => {
  const agora = Date.now()
  const { tenant, user } = await cadastrar({
    nomeNegocio: "Teste do trial", nome: "Produtora", email: "trial@teste.local",
    senha: "SenhaDeTeste123", aceiteTermos: true,
  }, { agendarEnvio: () => undefined })
  const limite = tenant.trialAteEm!
  expect(limite.getTime() - agora).toBeGreaterThanOrEqual(14 * 86400000)
  expect(limite.getTime() - Date.now()).toBeLessThanOrEqual(14 * 86400000)
  expect(await obterAssinaturaSaas(tenant.id, new Date(limite.getTime() - 1))).toMatchObject({
    trialAteEm: limite, assinatura: { status: "TRIAL", plano: { codigo: "pro" } },
  })
  const resultados = await Promise.all([obterAssinaturaSaas(tenant.id, limite), obterAssinaturaSaas(tenant.id, limite)])
  for (const resultado of resultados) expect(resultado).toMatchObject({
    trialAteEm: null, assinatura: { status: "ATIVA", plano: { codigo: "gratis" } },
  })
  expect(await prisma.membership.findFirst({ where: { tenantId: tenant.id, userId: user.id } })).toMatchObject({ papel: "DONO" })
  expect(await prisma.auditLog.count({ where: { tenantId: tenant.id, acao: "EXPIRAR_TRIAL" } })).toBe(1)

  const outro = await criarTenantDeTeste()
  const rota = () => GET(new Request(`http://localhost/api/v1/assinatura?tenantId=${tenant.id}`), { params: Promise.resolve({}) })
  sessao.tenantId = outro.tenant.id
  expect(await (await rota()).json()).toMatchObject({ assinatura: null })
  sessao.tenantId = tenant.id
  expect(await (await rota()).json()).toMatchObject({ assinatura: { plano: { codigo: "gratis" } } })
  sessao.papel = "COZINHA"
  expect((await rota()).status).toBe(403)
})

it("RF-006: cron autenticado expira somente trials vencidos e aceita execução repetida", async () => {
  const { GET: cron } = await import("@/app/api/cron/trial-e-inadimplencia/route")
  const { reiniciarEnvParaTestes } = await import("@/lib/config/env")
  const segredo = "segredo-de-teste-do-cron-com-32-caracteres"
  vi.stubEnv("CRON_SECRET", segredo)
  reiniciarEnvParaTestes()
  try {
    const criar = (prefixo: string) => cadastrar({
      nomeNegocio: `Negócio ${prefixo}`, nome: "Produtora", email: `${prefixo}@teste.local`,
      senha: "SenhaDeTeste123", aceiteTermos: true,
    }, { agendarEnvio: () => undefined })
    const vencido = await criar("vencido")
    const vigente = await criar("vigente")
    await prisma.tenant.update({ where: { id: vencido.tenant.id }, data: { trialAteEm: new Date(Date.now() - 1000) } })
    const rodar = (token: string) => cron(new Request("http://localhost/api/cron/trial-e-inadimplencia", {
      headers: { Authorization: `Bearer ${token}` },
    }), { params: Promise.resolve({}) })
    expect((await rodar("incorreto")).status).toBe(401)
    expect(await (await rodar(segredo)).json()).toEqual({ trials: { processados: 1, podeHaverMais: false }, inadimplentes: { processados: 0, podeHaverMais: false } })
    expect(await (await rodar(segredo)).json()).toEqual({ trials: { processados: 0, podeHaverMais: false }, inadimplentes: { processados: 0, podeHaverMais: false } })
    expect(await prisma.tenant.findUnique({ where: { id: vigente.tenant.id } })).toMatchObject({ status: "TRIAL" })
    expect(await prisma.tenant.findUnique({ where: { id: vencido.tenant.id } })).toMatchObject({ status: "ATIVO", trialAteEm: null })
  } finally {
    vi.unstubAllEnvs()
    reiniciarEnvParaTestes()
  }
})

it("RF-007: duas criações disputam a última vaga sem bloquear leitura após suspensão", async () => {
  const { montarCenarioDeProducao } = await import("./ajudantes-producao")
  const { resolverTenantDoPedidoPublico, resolverTenantPublico, vitrineEstaSuspensa } = await import("@/lib/tenant/tenant-publico")
  const c = await montarCenarioDeProducao("Última vaga")
  const plano = await prisma.planoSaas.create({
    data: { codigo: "gratis", nome: "Grátis", precoMensalCentavos: 0, limitePedidosMes: 1, modulosIncluidos: [] },
  })
  await prisma.assinaturaSaas.create({ data: { tenantId: c.tenant.id, planoId: plano.id, status: "ATIVA" } })
  const resultados = await Promise.allSettled([c.pedido(1, 1, "CONFIRMADO"), c.pedido(2, 1, "CONFIRMADO")])
  expect(resultados.filter((resultado) => resultado.status === "fulfilled")).toHaveLength(1)
  expect(resultados.find((resultado) => resultado.status === "rejected")).toMatchObject({ reason: { code: "LIMITE_DE_PEDIDOS" } })
  const pedido = await prisma.pedido.findFirstOrThrow({ where: { tenantId: c.tenant.id } })
  await prisma.tenant.update({ where: { id: c.tenant.id }, data: { status: "SUSPENSO" } })
  await expect(c.pedido(3, 1, "CONFIRMADO")).rejects.toMatchObject({ code: "NEGOCIO_INDISPONIVEL" })
  expect(await resolverTenantPublico(c.tenant.slug)).toBeNull()
  expect(await vitrineEstaSuspensa(c.tenant.slug)).toBe(true)
  expect(await resolverTenantDoPedidoPublico(pedido.publicToken)).toEqual({ id: c.tenant.id })
  expect((await obterAssinaturaSaas(c.tenant.id)).uso?.pedidos).toEqual({ limite: 1, usado: 1, estado: "ATINGIDO" })
})

it("RF-006: contrata Essencial no Asaas sandbox e guarda os identificadores", async () => {
  vi.stubEnv("ASAAS_API_KEY", "chave-de-sandbox")
  vi.stubEnv("ASAAS_WEBHOOK_TOKEN", "token-de-webhook-com-32-caracteres-exatos")
  reiniciarEnvParaTestes()
  const respostas = [
    { id: "cus_teste" },
    { id: "sub_teste", nextDueDate: "2026-12-03" },
  ]
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(respostas.shift()), { status: 200 }))
  vi.stubGlobal("fetch", fetchMock)
  try {
    const gratis = await prisma.planoSaas.create({ data: { codigo: "gratis", nome: "Grátis", precoMensalCentavos: 0, limitePedidosMes: 30, modulosIncluidos: [] } })
    const essencial = await prisma.planoSaas.create({ data: { codigo: "essencial", nome: "Essencial", precoMensalCentavos: 3990, limitePedidosMes: 300, modulosIncluidos: [] } })
    const { tenant } = await criarTenantDeTeste("Cobrança")
    await prisma.assinaturaSaas.create({ data: { tenantId: tenant.id, planoId: gratis.id, status: "ATIVA" } })
    await trocarPlanoSaas(tenant.id, "essencial", new Date("2026-12-02T12:00:00Z"))
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(await prisma.assinaturaSaas.findUnique({ where: { tenantId: tenant.id } })).toMatchObject({ planoId: essencial.id, gateway: "asaas", gatewayClienteId: "cus_teste", gatewayAssinaturaId: "sub_teste", status: "ATIVA" })
  } finally {
    vi.unstubAllEnvs(); vi.unstubAllGlobals(); reiniciarEnvParaTestes()
  }
})

it("RF-006: webhook Asaas atualiza inadimplência e é idempotente", async () => {
  vi.stubEnv("ASAAS_WEBHOOK_TOKEN", "token-de-webhook-com-32-caracteres-exatos")
  reiniciarEnvParaTestes()
  try {
    const plano = await prisma.planoSaas.create({ data: { codigo: "essencial", nome: "Essencial", precoMensalCentavos: 3990, modulosIncluidos: [] } })
    const { tenant } = await criarTenantDeTeste("Webhook")
    await prisma.assinaturaSaas.create({ data: { tenantId: tenant.id, planoId: plano.id, status: "ATIVA", gateway: "asaas", gatewayAssinaturaId: "sub_webhook" } })
    const corpo = { id: "evt_inadimplente", event: "PAYMENT_OVERDUE", payment: { subscription: "sub_webhook", status: "OVERDUE" } }
    const request = () => POSTWebhook(new Request("http://localhost/api/webhooks/pagamentos", { method: "POST", headers: { "content-type": "application/json", "asaas-access-token": "token-de-webhook-com-32-caracteres-exatos" }, body: JSON.stringify(corpo) }), { params: Promise.resolve({}) })
    expect((await request()).status).toBe(200)
    expect((await request()).status).toBe(200)
    expect(await prisma.assinaturaSaas.findUnique({ where: { tenantId: tenant.id } })).toMatchObject({ status: "INADIMPLENTE", suspenderEm: expect.any(Date) })
    expect(await prisma.eventoWebhook.count({ where: { eventoId: "evt_inadimplente" } })).toBe(1)
  } finally {
    vi.unstubAllEnvs(); reiniciarEnvParaTestes()
  }
})
