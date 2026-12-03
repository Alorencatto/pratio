import { hashSync } from "bcryptjs"
import { afterAll, beforeEach, describe, expect, it } from "vitest"

import { criarSessao, renovarSessao, selecionarTenantNaSessao } from "@/lib/auth/sessao"
import { verificarAcesso } from "@/lib/auth/tokens"
import { aceitarConvite } from "@/lib/auth/convites"
import { prisma } from "@/lib/prisma"
import { cadastrar } from "@/lib/services/plataforma/cadastro"
import { atualizarMembro, criarConvite, listarEquipe } from "@/lib/services/equipe"
import { esquemaFiltrosEquipe } from "@/lib/schemas/equipe"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("equipe e convites (RF-008)", () => {
  beforeEach(() => limparBanco())
  afterAll(() => prisma.$disconnect())

  it("RF-008 mantém o negócio do convite ao renovar a sessão", async () => {
    const origem = await criarTenantDeTeste("Origem")
    const destino = await criarTenantDeTeste("Destino")
    const sessao = await criarSessao(origem.user)
    const convite = await criarConvite(destino.tenant.id, destino.user.id, { email: origem.user.email, papel: "COZINHA" })
    await aceitarConvite(origem.user.id, convite.token)
    await selecionarTenantNaSessao(sessao.sessaoId, origem.user.id, destino.tenant.id)
    const renovada = await renovarSessao(sessao.refresh)
    expect(await verificarAcesso(renovada!.acesso)).toMatchObject({ tid: destino.tenant.id })
  })

  it("cria convite com hash, expiração e auditoria", async () => {
    const { tenant, user } = await criarTenantDeTeste("Equipe")
    const convite = await criarConvite(tenant.id, user.id, { email: "cozinha@teste.local", papel: "COZINHA" })
    expect(convite.token).not.toBe(convite.email)
    expect(convite.expiraEm.getTime()).toBeGreaterThan(Date.now() + 6 * 86_400_000)
    const salvo = await prisma.convite.findUniqueOrThrow({ where: { id: convite.id } })
    expect(salvo.tokenHash).not.toContain(convite.token)
    expect(await prisma.auditLog.findFirst({ where: { tenantId: tenant.id, entidade: "Convite", acao: "CONVIDAR" } })).not.toBeNull()
  })

  it("aceita convite no cadastro sem criar outro tenant", async () => {
    const { tenant, user } = await criarTenantDeTeste("Convite")
    const convite = await criarConvite(tenant.id, user.id, { email: "ajudante@teste.local", papel: "COZINHA" })
    const resultado = await cadastrar({ nomeNegocio: "Ignorado no convite", nome: "Ajudante", email: "ajudante@teste.local", senha: "senha-segura-123", aceiteTermos: true, conviteToken: convite.token })
    expect(resultado.tenant.id).toBe(tenant.id)
    expect(await prisma.tenant.count()).toBe(1)
    expect(await prisma.membership.findFirstOrThrow({ where: { userId: resultado.user.id, tenantId: tenant.id } })).toMatchObject({ papel: "COZINHA", ativo: true })
    expect(await prisma.convite.findUniqueOrThrow({ where: { id: convite.id } })).toMatchObject({ aceitoEm: expect.any(Date) })
  })

  it("aceita convite de usuário existente e recusa e-mail diferente ou segundo uso", async () => {
    const { tenant, user } = await criarTenantDeTeste("Convite")
    const convite = await criarConvite(tenant.id, user.id, { email: "existente@teste.local", papel: "ATENDENTE" })
    const existente = await prisma.user.create({ data: { email: "existente@teste.local", nome: "Existente", passwordHash: hashSync("senha-segura-123", 4), emailVerifiedAt: new Date() } })
    await expect(aceitarConvite(existente.id, convite.token)).resolves.toEqual({ tenantId: tenant.id })
    await expect(aceitarConvite(existente.id, convite.token)).rejects.toMatchObject({ code: "CONVITE_INVALIDO" })
    const outro = await prisma.user.create({ data: { email: "outro@teste.local", nome: "Outro", passwordHash: hashSync("senha-segura-123", 4) } })
    const segundo = await criarConvite(tenant.id, user.id, { email: "segundo@teste.local", papel: "ENTREGADOR" })
    await expect(aceitarConvite(outro.id, segundo.token)).rejects.toMatchObject({ code: "EMAIL_CONVITE_DIVERGENTE" })
  })

  it("não permite remover ou rebaixar o último Dono", async () => {
    const { tenant, user } = await criarTenantDeTeste("Dono")
    const membro = await prisma.membership.findFirstOrThrow({ where: { tenantId: tenant.id, userId: user.id } })
    await expect(atualizarMembro(tenant.id, user.id, membro.id, { papel: "GERENTE" })).rejects.toMatchObject({ code: "ULTIMO_DONO" })
    await expect(atualizarMembro(tenant.id, user.id, membro.id, { ativo: false })).rejects.toMatchObject({ code: "ULTIMO_DONO" })
  })

  it("lista somente membros ativos e convites pendentes do tenant", async () => {
    const { tenant, user } = await criarTenantDeTeste("Lista")
    await criarConvite(tenant.id, user.id, { email: "lista@teste.local", papel: "GERENTE" })
    const equipe = await listarEquipe(tenant.id)
    expect(equipe.membros).toHaveLength(1)
    expect(equipe.membros[0]?.papel).toBe("DONO")
    expect(equipe.convites).toHaveLength(1)
  })

  it("pagina membros e filtra por papel e nome dentro do tenant", async () => {
    const { tenant, user } = await criarTenantDeTeste("Equipe paginada")
    const cozinha = await prisma.user.create({ data: { email: "cozinha-paginada@teste.local", nome: "Cozinha Paginada", passwordHash: "x" } })
    const gerente = await prisma.user.create({ data: { email: "gerente-paginado@teste.local", nome: "Gerente Paginado", passwordHash: "x" } })
    await prisma.membership.createMany({ data: [
      { userId: cozinha.id, tenantId: tenant.id, papel: "COZINHA" },
      { userId: gerente.id, tenantId: tenant.id, papel: "GERENTE" },
    ] })
    const primeira = await listarEquipe(tenant.id, esquemaFiltrosEquipe.parse({ limite: 2 }))
    expect(primeira.membros).toHaveLength(2)
    expect(primeira.proximoCursorMembros).toBeTruthy()
    const segunda = await listarEquipe(tenant.id, esquemaFiltrosEquipe.parse({ limite: 2, cursor: primeira.proximoCursorMembros }))
    expect(segunda.membros).toHaveLength(1)
    expect((await listarEquipe(tenant.id, esquemaFiltrosEquipe.parse({ papel: "COZINHA" }))).membros).toMatchObject([{ nome: "Cozinha Paginada" }])
    expect((await listarEquipe(tenant.id, esquemaFiltrosEquipe.parse({ busca: user.nome }))).membros).toMatchObject([{ nome: user.nome }])
  })

  it("exige Dono para convidar, respeita limite do plano e isola tenants", async () => {
    const a = await criarTenantDeTeste("A")
    const b = await criarTenantDeTeste("B")
    const gerente = await prisma.user.create({ data: { email: "gerente@teste.local", nome: "Gerente", passwordHash: hashSync("senha-segura-123", 4) } })
    await prisma.membership.create({ data: { userId: gerente.id, tenantId: a.tenant.id, papel: "GERENTE" } })
    await expect(criarConvite(a.tenant.id, gerente.id, { email: "negado@teste.local", papel: "COZINHA" })).rejects.toMatchObject({ code: "SEM_PERMISSAO" })
    const plano = await prisma.planoSaas.create({ data: { codigo: "teste", nome: "Teste", precoMensalCentavos: 0, limiteMembros: 1, modulosIncluidos: [] } })
    await prisma.assinaturaSaas.create({ data: { tenantId: a.tenant.id, planoId: plano.id } })
    await expect(criarConvite(a.tenant.id, a.user.id, { email: "limite@teste.local", papel: "COZINHA" })).rejects.toMatchObject({ code: "LIMITE_DE_MEMBROS" })
    expect((await listarEquipe(b.tenant.id)).membros[0]?.userId).toBe(b.user.id)
    const membroA = await prisma.membership.findFirstOrThrow({ where: { tenantId: a.tenant.id, userId: a.user.id } })
    await expect(atualizarMembro(b.tenant.id, b.user.id, membroA.id, { papel: "GERENTE" })).rejects.toMatchObject({ status: 404 })
  })
})
