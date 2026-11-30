import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { hashToken } from "@/lib/auth/tokens"
import type { Email } from "@/lib/integrations/email"
import { prisma } from "@/lib/prisma"
import {
  entrar,
  redefinirSenha,
  solicitarRedefinicaoDeSenha,
  trocarSenha,
  verificarEmail,
} from "@/lib/services/plataforma/autenticacao"
import { cadastrar } from "@/lib/services/plataforma/cadastro"
import { renovarSessao, encerrarSessao } from "@/lib/auth/sessao"
import { ErroDeNegocio } from "@/lib/http/erros"

import { limparBanco } from "./ajudantes"

const enviados: Email[] = []
vi.mock("@/lib/integrations/email", () => ({
  enviarEmail: async (email: Email) => {
    enviados.push(email)
  },
}))

const tokenDoUltimoEmail = () => {
  const texto = enviados.at(-1)?.texto ?? ""
  return decodeURIComponent(/token=([^\s]+)/.exec(texto)?.[1] ?? "")
}

const dadosDeCadastro = {
  nomeNegocio: "Doces da Ana",
  nome: "Ana",
  email: "ana@exemplo.com",
  senha: "senha-segura-123",
  aceiteTermos: true as const,
}

describe("autenticação e cadastro (RF-001, RF-002)", () => {
  beforeEach(async () => {
    enviados.length = 0
    await limparBanco()
  })
  afterAll(() => prisma.$disconnect())

  it("cadastro cria usuário, tenant em trial, membership de Dono, config financeira e auditoria", async () => {
    const { user, tenant } = await cadastrar(dadosDeCadastro)
    expect(tenant.slug).toBe("doces-da-ana")
    expect(tenant.status).toBe("TRIAL")
    expect(tenant.trialAteEm!.getTime()).toBeGreaterThan(Date.now() + 13 * 86_400_000)
    const membership = await prisma.membership.findFirstOrThrow({ where: { userId: user.id } })
    expect(membership).toMatchObject({ tenantId: tenant.id, papel: "DONO", ativo: true })
    expect(await prisma.configFinanceira.count({ where: { tenantId: tenant.id } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { tenantId: tenant.id, entidade: "Tenant", acao: "CRIAR" } })).toBe(1)
    expect(user.passwordHash).not.toContain("senha-segura")
    expect(enviados).toHaveLength(1)
    expect(enviados[0]?.assunto).toMatch(/Confirme seu e-mail/)
  })

  it("RF-001: cadastro devolve antes do envio quando o envio é agendado", async () => {
    const agendadas: (() => Promise<void>)[] = []
    const { user } = await cadastrar(dadosDeCadastro, {
      agendarEnvio: (tarefa) => {
        agendadas.push(tarefa)
      },
    })
    expect(user.email).toBe(dadosDeCadastro.email)
    expect(enviados).toHaveLength(0)
    expect(agendadas).toHaveLength(1)
    await agendadas[0]!()
    expect(enviados).toHaveLength(1)
    expect(enviados[0]?.assunto).toMatch(/Confirme seu e-mail/)
  })

  it("e-mail repetido é recusado e slugs são numerados", async () => {
    await cadastrar(dadosDeCadastro)
    await expect(cadastrar(dadosDeCadastro)).rejects.toMatchObject({ code: "EMAIL_JA_CADASTRADO", status: 409 })
    const outro = await cadastrar({ ...dadosDeCadastro, email: "outra@exemplo.com" })
    expect(outro.tenant.slug).toBe("doces-da-ana-2")
  })

  it("verificação de e-mail: confirma, é idempotente e rejeita token adulterado", async () => {
    const { user } = await cadastrar(dadosDeCadastro)
    const token = tokenDoUltimoEmail()
    await verificarEmail(token)
    const confirmado = await prisma.user.findUniqueOrThrow({ where: { id: user.id } })
    expect(confirmado.emailVerifiedAt).not.toBeNull()
    await expect(verificarEmail(token)).resolves.toBeUndefined()
    await expect(verificarEmail(token.slice(0, -3) + "abc")).rejects.toMatchObject({ code: "LINK_INVALIDO" })
  })

  it("login: sucesso, senha errada e e-mail inexistente dão a mesma resposta", async () => {
    await cadastrar(dadosDeCadastro)
    const tokens = await entrar("ana@exemplo.com", "senha-segura-123", { ip: "1.1.1.1" })
    const sessao = await prisma.sessao.findUniqueOrThrow({ where: { id: tokens.sessaoId } })
    expect(sessao.refreshTokenHash).toBe(hashToken(tokens.refresh))
    expect(sessao.refreshTokenHash).not.toBe(tokens.refresh)
    expect(sessao.tenantId).not.toBeNull()

    const erroSenha = await entrar("ana@exemplo.com", "errada-errada-1", {}).catch((e: unknown) => e)
    const erroEmail = await entrar("ninguem@exemplo.com", "qualquer-coisa-1", {}).catch((e: unknown) => e)
    expect(erroSenha).toBeInstanceOf(ErroDeNegocio)
    expect(erroSenha).toMatchObject({ status: 401, code: "CREDENCIAIS_INVALIDAS" })
    expect((erroEmail as ErroDeNegocio).message).toBe((erroSenha as ErroDeNegocio).message)
  })

  it("conta inativa não entra", async () => {
    const { user } = await cadastrar(dadosDeCadastro)
    await prisma.user.update({ where: { id: user.id }, data: { ativo: false } })
    await expect(entrar("ana@exemplo.com", "senha-segura-123", {})).rejects.toMatchObject({ status: 401 })
  })

  it("refresh rotaciona o token e a reutilização do antigo revoga a sessão inteira", async () => {
    await cadastrar(dadosDeCadastro)
    const inicial = await entrar("ana@exemplo.com", "senha-segura-123", {})
    const segundo = await renovarSessao(inicial.refresh)
    expect(segundo).not.toBeNull()
    expect(segundo!.refresh).not.toBe(inicial.refresh)

    // Reuso do refresh antigo = possível roubo: nega e revoga.
    expect(await renovarSessao(inicial.refresh)).toBeNull()
    const sessao = await prisma.sessao.findUniqueOrThrow({ where: { id: inicial.sessaoId } })
    expect(sessao.revokedAt).not.toBeNull()
    expect(await renovarSessao(segundo!.refresh)).toBeNull()
  })

  it("logout revoga a sessão; refresh inválido ou de outra chave é rejeitado", async () => {
    await cadastrar(dadosDeCadastro)
    const tokens = await entrar("ana@exemplo.com", "senha-segura-123", {})
    await encerrarSessao(tokens.sessaoId)
    expect(await renovarSessao(tokens.refresh)).toBeNull()
    expect(await renovarSessao("isto-nao-e-um-jwt")).toBeNull()
    expect(await renovarSessao(tokens.acesso)).toBeNull() // access token não serve como refresh
  })

  it("redefinição de senha: link vale uma vez, troca a senha e encerra as sessões", async () => {
    await cadastrar(dadosDeCadastro)
    const sessaoAntiga = await entrar("ana@exemplo.com", "senha-segura-123", {})
    enviados.length = 0

    await solicitarRedefinicaoDeSenha("ana@exemplo.com")
    expect(enviados).toHaveLength(1)
    const token = tokenDoUltimoEmail()

    await redefinirSenha(token, "nova-senha-segura-456")
    await expect(entrar("ana@exemplo.com", "senha-segura-123", {})).rejects.toMatchObject({ status: 401 })
    await expect(entrar("ana@exemplo.com", "nova-senha-segura-456", {})).resolves.toBeDefined()
    expect(await renovarSessao(sessaoAntiga.refresh)).toBeNull()

    // Segundo uso do mesmo link: a impressão da senha mudou, então não vale mais.
    await expect(redefinirSenha(token, "outra-senha-qualquer-789")).rejects.toMatchObject({ code: "LINK_INVALIDO" })
  })

  it("e-mail inexistente no esqueci-senha não envia nada nem revela a ausência", async () => {
    await expect(solicitarRedefinicaoDeSenha("ninguem@exemplo.com")).resolves.toBeUndefined()
    expect(enviados).toHaveLength(0)
  })

  it("troca de senha exige a atual e mantém só a sessão corrente", async () => {
    await cadastrar(dadosDeCadastro)
    const atual = await entrar("ana@exemplo.com", "senha-segura-123", {})
    const outra = await entrar("ana@exemplo.com", "senha-segura-123", {})
    const user = await prisma.user.findUniqueOrThrow({ where: { email: "ana@exemplo.com" } })

    await expect(trocarSenha(user.id, atual.sessaoId, "errada-errada-1", "senha-nova-123456")).rejects.toMatchObject({
      code: "SENHA_ATUAL_INCORRETA",
    })
    await trocarSenha(user.id, atual.sessaoId, "senha-segura-123", "senha-nova-123456")
    expect((await prisma.sessao.findUniqueOrThrow({ where: { id: atual.sessaoId } })).revokedAt).toBeNull()
    expect((await prisma.sessao.findUniqueOrThrow({ where: { id: outra.sessaoId } })).revokedAt).not.toBeNull()
  })
})
