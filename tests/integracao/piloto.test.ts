import { afterAll, beforeEach, expect, it, vi } from "vitest"

import { POST } from "@/app/api/v1/plataforma/piloto/route"
import { GET, PATCH } from "@/app/api/v1/plataforma/piloto/[id]/route"
import { obterConvitePublico } from "@/lib/auth/convites"
import { env, reiniciarEnvParaTestes } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { cadastrar } from "@/lib/services/plataforma/cadastro"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ userId: "", superAdmin: false }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => false }))

const caminho = "/api/v1/plataforma/piloto"
function requisicao(method: string, path: string, dados: unknown) {
  const origin = new URL(env().APP_URL).origin
  return new Request(new URL(path, origin), { method, headers: { Origin: origin }, body: JSON.stringify(dados) })
}

beforeEach(limparBanco)
afterAll(() => prisma.$disconnect())

it("RF-010: só a plataforma convida, cria cortesia de uso único e registra Pix e status com auditoria", async () => {
  const { tenant: outro, user } = await criarTenantDeTeste()
  Object.assign(sessao, { userId: user.id, superAdmin: false })
  await prisma.planoSaas.create({ data: { codigo: "pro", nome: "Pro", precoMensalCentavos: 9900, modulosIncluidos: [] } })
  const convite = { nomeNegocio: "Confeitaria do piloto", email: "produtora@teste.local" }
  const criar = () => POST(requisicao("POST", caminho, convite), { params: Promise.resolve({}) })
  expect((await criar()).status).toBe(403)
  sessao.superAdmin = true

  const resposta = await criar()
  expect(resposta.status).toBe(201)
  const dados = await resposta.json() as { tenantId: string; caminho: string }
  const token = dados.caminho.split("/").at(-1)!
  expect(await obterConvitePublico(token)).toMatchObject({ papel: "DONO", email: convite.email })
  expect(await prisma.assinaturaSaas.findUnique({ where: { tenantId: dados.tenantId } }))
    .toMatchObject({ status: "CORTESIA", proximaCobrancaEm: null })
  const cadastro = { ...convite, nome: "Produtora", senha: "SenhaTeste123", aceiteTermos: true as const }
  const opcoes = { agendarEnvio: () => undefined }
  const envAntes = process.env.CADASTRO_SOMENTE_CONVITE
  process.env.CADASTRO_SOMENTE_CONVITE = "true"
  reiniciarEnvParaTestes()
  try {
    await expect(cadastrar(cadastro, opcoes)).rejects.toMatchObject({ code: "CADASTRO_POR_CONVITE" })
    await expect(cadastrar({ ...cadastro, email: "outro@teste.local", conviteToken: token }, opcoes))
      .rejects.toMatchObject({ code: "EMAIL_CONVITE_DIVERGENTE" })
    const aceito = await cadastrar({ ...cadastro, conviteToken: token }, opcoes)
    expect(aceito.tenant.id).toBe(dados.tenantId)
    expect(await obterConvitePublico(token)).toBeNull()
    expect(await prisma.membership.findFirst({ where: { userId: aceito.user.id, tenantId: dados.tenantId } })).toMatchObject({ papel: "DONO" })
  } finally {
    if (envAntes === undefined) delete process.env.CADASTRO_SOMENTE_CONVITE
    else process.env.CADASTRO_SOMENTE_CONVITE = envAntes
    reiniciarEnvParaTestes()
  }

  const pagamento = { acao: "pagamento", valorCentavos: 3990, data: "2026-12-02", referencia: "pix-piloto-001" }
  const atualizar = (id: string, corpo: unknown) => PATCH(requisicao("PATCH", `${caminho}/${id}`, corpo), { params: Promise.resolve({ id }) })
  sessao.superAdmin = false
  expect((await atualizar(dados.tenantId, pagamento)).status).toBe(403)
  sessao.superAdmin = true
  expect((await atualizar(outro.id, pagamento)).status).toBe(404)
  expect((await atualizar(dados.tenantId, pagamento)).status).toBe(200)
  expect((await atualizar(dados.tenantId, pagamento)).status).toBe(409)
  const consultar = (id: string) => GET(new Request(`${new URL(env().APP_URL).origin}${caminho}/${id}`), {
    params: Promise.resolve({ id }),
  })
  expect((await consultar(outro.id)).status).toBe(404)
  const historico = await (await consultar(dados.tenantId)).json()
  expect(historico.pagamentos).toEqual([{
    id: expect.any(String), data: pagamento.data, referencia: pagamento.referencia, valorCentavos: 3990,
  }])
  sessao.superAdmin = false
  expect((await consultar(dados.tenantId)).status).toBe(403)
  sessao.superAdmin = true
  expect((await atualizar(dados.tenantId, { acao: "status", status: "SUSPENSO" })).status).toBe(200)
  expect(await prisma.tenant.findUnique({ where: { id: dados.tenantId } })).toMatchObject({ status: "SUSPENSO" })
  expect(await prisma.auditLog.findFirst({ where: { tenantId: dados.tenantId, acao: "REGISTRAR_PIX_PILOTO" } }))
    .toMatchObject({ userId: user.id, depois: { referencia: pagamento.referencia, valorCentavos: 3990 } })
})

it("#37: agrega ativação, publicação, retenção e custos sem contar convite pendente", async () => {
  const { obterMetricasDoProduto } = await import("@/lib/services/plataforma/metricas-do-produto")
  const { montarCenarioDeProducao } = await import("./ajudantes-producao")
  const c = await montarCenarioDeProducao("Métricas")
  const pedido = await c.pedido(1, 1, "CONFIRMADO")
  const retencao = await c.pedido(2, 1, "CONFIRMADO")
  const agora = Date.now()
  const dias = (n: number) => new Date(agora - n * 86400000)
  await prisma.tenant.update({ where: { id: c.tenant.id }, data: { createdAt: dias(30) } })
  await prisma.pedido.update({ where: { id: pedido.id }, data: { createdAt: dias(29) } })
  await prisma.pedido.update({ where: { id: retencao.id }, data: { createdAt: dias(8) } })
  await prisma.auditLog.create({ data: {
    tenantId: c.tenant.id, entidade: "Cardapio", entidadeId: "publicado", acao: "PUBLICAR",
    createdAt: new Date(dias(30).getTime() + 20 * 60000),
  } })
  const pendente = await prisma.tenant.create({ data: { nome: "Convite pendente", slug: "convite-pendente" } })
  await prisma.auditLog.create({ data: {
    tenantId: pendente.id, entidade: "Convite", entidadeId: "pendente", acao: "CONVIDAR_NEGOCIO_PILOTO",
  } })
  expect(await obterMetricasDoProduto()).toEqual({
    negocios: 1, elegiveisAtivacao: 1, ativados: 1, medianaMinutosAteCardapio: 20,
    elegiveisRetencao: 1, retidos: 1, produtosAtivos: 1, produtosComCusto: 1,
  })
})

it("RF-010: vincula o suporte ao operador e à sessão e registra apenas um encerramento simultâneo", async () => {
  const { encerrarSuporte, iniciarSuporte, obterSuporte } = await import("@/lib/auth/suporte")
  const { tenant, user } = await criarTenantDeTeste("Suporte do piloto")
  const plano = await prisma.planoSaas.create({
    data: { codigo: "pro", nome: "Pro", precoMensalCentavos: 9900, modulosIncluidos: [] },
  })
  await prisma.assinaturaSaas.create({ data: { tenantId: tenant.id, planoId: plano.id, status: "CORTESIA" } })
  const token = await iniciarSuporte(user.id, "sessao-do-operador", tenant.id, "Acompanhar operação")
  expect(await obterSuporte(user.id, "outra-sessao", token)).toBeNull()
  expect(await obterSuporte("outro-operador", "sessao-do-operador", token)).toBeNull()
  expect(await obterSuporte(user.id, "sessao-do-operador", token)).toMatchObject({ tenantId: tenant.id })
  await Promise.all([
    encerrarSuporte(user.id, "sessao-do-operador", token),
    encerrarSuporte(user.id, "sessao-do-operador", token),
  ])
  expect(await obterSuporte(user.id, "sessao-do-operador", token)).toBeNull()
  expect(await prisma.auditLog.count({ where: { tenantId: tenant.id, acao: "ENCERRAR_SUPORTE" } })).toBe(1)
})
