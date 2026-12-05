import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { EVENTOS_NOTIFICACAO } from "@/lib/config/modelos-mensagem"
import { CATEGORIAS_PADRAO } from "@/lib/config/categorias-padrao"
import { estadoDosModulos } from "@/lib/domain/modulos"
import { termosDaMarca } from "@/lib/domain/termos-de-marca"
import type { DadosConfiguracaoDoNegocio } from "@/lib/schemas/negocio"
import {
  atualizarConfiguracaoDoNegocio,
  atualizarModulosDoNegocio,
  obterConfiguracaoDoNegocio,
} from "@/lib/services/configuracao-do-negocio"
import { concluirOnboarding, onboardingConcluido, progressoDeAtivacao } from "@/lib/services/onboarding"
import { verificarSlug } from "@/lib/services/disponibilidade-de-slug"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

/** RF-003, RF-004 e RF-005: onboarding, configuração do negócio e módulos. */
describe("negócio: onboarding, configurações e módulos (RF-003 a RF-005)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())

  beforeEach(limparBanco)

  const configuracaoBase: DadosConfiguracaoDoNegocio = {
    descricao: "Doces caseiros feitos na hora.",
    email: "contato@doces.local",
    telefone: "(11) 3333-4444",
    whatsapp: "(11) 99999-0001",
    corPrimaria: "#16a34a",
    termos: termosDaMarca("DOCERIA", null),
    politicasComerciais: "",
    chavePix: "chave-secreta-pix-42",
    pixNomeRecebedor: "",
    pixCidadeRecebedor: "",
    horarioCorte: "18:00",
    antecedenciaMinimaHoras: 12,
    aceitaRetirada: true,
    aceitaEntrega: true,
    taxaEntregaPadraoCentavos: 800,
    pedidoMinimoCentavos: 3000,
  }

  describe("onboarding (RF-003)", () => {
    it("grava nome, endereço e tipo, aplica módulos, categorias e modelos de mensagem, e marca como concluído", async () => {
      const { tenant, user } = await criarTenantDeTeste("Ana")

      await concluirOnboarding(tenant.id, user.id, { nomeNegocio: "Doces da Ana", slug: "doces-da-ana", tipoOperacao: "DOCERIA" })

      const db = prismaDoTenant(tenant.id)
      const atualizado = await db.tenant.findUniqueOrThrow({ where: { id: tenant.id } })
      expect(atualizado).toMatchObject({ nome: "Doces da Ana", slug: "doces-da-ana", tipoOperacao: "DOCERIA" })

      const modulos = await db.tenantModulo.findMany()
      const esperado = estadoDosModulos("DOCERIA")
      for (const m of modulos) expect(m.ativo).toBe(esperado[m.modulo])
      expect(modulos).toHaveLength(5)

      const categorias = await db.categoria.findMany()
      expect(categorias).toHaveLength(CATEGORIAS_PADRAO.DOCERIA.length)

      expect(await db.modeloMensagem.count()).toBe(EVENTOS_NOTIFICACAO.length)
      expect(await onboardingConcluido(tenant.id)).toBe(true)
    })

    it("não aceita concluir duas vezes (409 ONBOARDING_CONCLUIDO) e não duplica padrões", async () => {
      const { tenant, user } = await criarTenantDeTeste("Bruno")
      const dados = { nomeNegocio: "Salgados do Bruno", slug: "salgados-do-bruno", tipoOperacao: "MARMITA_TRADICIONAL" as const }
      await concluirOnboarding(tenant.id, user.id, dados)
      const categoriasAntes = await prismaDoTenant(tenant.id).categoria.count()

      await expect(concluirOnboarding(tenant.id, user.id, dados)).rejects.toMatchObject({ status: 409, code: "ONBOARDING_CONCLUIDO" })
      expect(await prismaDoTenant(tenant.id).categoria.count()).toBe(categoriasAntes)
    })

    it("recusa um endereço já usado por outro negócio (SLUG_EM_USO), sem depender do formulário", async () => {
      const { tenant: a, user: ua } = await criarTenantDeTeste("A")
      const { tenant: b, user: ub } = await criarTenantDeTeste("B")
      await concluirOnboarding(a.id, ua.id, { nomeNegocio: "Negócio A", slug: "negocio-a-unico", tipoOperacao: "OUTRO" })

      await expect(
        concluirOnboarding(b.id, ub.id, { nomeNegocio: "Negócio B", slug: "negocio-a-unico", tipoOperacao: "OUTRO" }),
      ).rejects.toMatchObject({ status: 409, code: "SLUG_EM_USO" })
      expect(await onboardingConcluido(b.id)).toBe(false)
    })

    it("considera onboarding concluído quando nome e endereço físico estão preenchidos (#124)", async () => {
      const { tenant } = await criarTenantDeTeste("Com Endereco")
      expect(await onboardingConcluido(tenant.id)).toBe(false)
      await prismaDoTenant(tenant.id).tenant.update({
        where: { id: tenant.id },
        data: { endereco: { logradouro: "Rua Teste", numero: "1", bairro: "Centro", cidade: "SP", uf: "SP" } },
      })
      expect(await onboardingConcluido(tenant.id)).toBe(true)
    })

    it("progresso de ativação reflete o catálogo do tenant sem vazar outros negócios", async () => {
      const { tenant: a } = await criarTenantDeTeste("ProgA")
      const { tenant: b } = await criarTenantDeTeste("ProgB")
      expect(await progressoDeAtivacao(a.id)).toEqual({
        insumo: false,
        receita: false,
        produto: false,
      })

      await prismaDoTenant(a.id).insumo.create({
        data: {
          tenantId: a.id,
          nome: "Farinha",
          tipo: "INGREDIENTE",
          unidadeBase: "G",
          embalagemQtde: 1000,
          embalagemPrecoCentavos: 600,
          custoPorUnidadeBaseCentavos: 0.6,
        },
      })

      expect(await progressoDeAtivacao(a.id)).toEqual({
        insumo: true,
        receita: false,
        produto: false,
      })
      expect(await progressoDeAtivacao(b.id)).toEqual({
        insumo: false,
        receita: false,
        produto: false,
      })
    })
  })

  describe("disponibilidade do endereço", () => {
    it("informa o motivo: reservado, formato inválido ou em uso por outro negócio", async () => {
      const { tenant: a, user } = await criarTenantDeTeste("A")
      const { tenant: b } = await criarTenantDeTeste("B")
      await concluirOnboarding(a.id, user.id, { nomeNegocio: "Negócio A", slug: "negocio-a-unico", tipoOperacao: "OUTRO" })

      expect(await verificarSlug("onboarding", b.id)).toEqual({ disponivel: false, motivo: "RESERVADO" })
      expect(await verificarSlug("Ab", b.id)).toEqual({ disponivel: false, motivo: "FORMATO" })
      expect(await verificarSlug("negocio-a-unico", b.id)).toEqual({ disponivel: false, motivo: "EM_USO" })
      expect(await verificarSlug("negocio-a-unico", a.id)).toEqual({ disponivel: true })
      expect(await verificarSlug("loja-do-bruno", b.id)).toEqual({ disponivel: true })
    })
  })

  describe("configuração do negócio (RF-005)", () => {
    it("grava, normaliza telefone e cor, e registra auditoria sem o valor da chave Pix", async () => {
      const { tenant, user } = await criarTenantDeTeste("Config")

      await atualizarConfiguracaoDoNegocio(tenant.id, user.id, configuracaoBase)

      const negocio = await obterConfiguracaoDoNegocio(tenant.id)
      expect(negocio).toMatchObject({
        descricao: "Doces caseiros feitos na hora.",
        telefone: "+551133334444",
        whatsapp: "+5511999990001",
        corPrimaria: "#16A34A",
        chavePix: "chave-secreta-pix-42",
        taxaEntregaPadraoCentavos: 800,
        pedidoMinimoCentavos: 3000,
      })

      const auditoria = await prismaDoTenant(tenant.id).auditLog.findMany({ where: { entidade: "Tenant", acao: "ATUALIZAR" } })
      expect(auditoria).toHaveLength(1)
      expect(JSON.stringify(auditoria[0])).not.toContain("chave-secreta-pix-42")
      expect(JSON.stringify(auditoria[0].depois)).toContain("[alterada]")
    })

    it("não registra auditoria quando nada mudou", async () => {
      const { tenant, user } = await criarTenantDeTeste("Sem mudanca")
      await atualizarConfiguracaoDoNegocio(tenant.id, user.id, configuracaoBase)
      await atualizarConfiguracaoDoNegocio(tenant.id, user.id, configuracaoBase)
      const auditoria = await prismaDoTenant(tenant.id).auditLog.count({ where: { entidade: "Tenant", acao: "ATUALIZAR" } })
      expect(auditoria).toBe(1)
    })
  })

  describe("módulos (RF-004)", () => {
    it("liga e desliga módulos opcionais e registra só o que mudou", async () => {
      const { tenant, user } = await criarTenantDeTeste("Modulos")
      await concluirOnboarding(tenant.id, user.id, { nomeNegocio: "Marmitas", slug: "marmitas-do-tenant", tipoOperacao: "DOCERIA" })

      const antes = (await obterConfiguracaoDoNegocio(tenant.id))!.modulos
      expect(antes.FINANCEIRO).toBe(true)
      expect(antes.ESTOQUE).toBe(false)

      await atualizarModulosDoNegocio(tenant.id, user.id, { ...antes, ESTOQUE: true, FINANCEIRO: false })

      const depois = (await obterConfiguracaoDoNegocio(tenant.id))!.modulos
      expect(depois).toMatchObject({ ESTOQUE: true, FINANCEIRO: false })

      const registro = await prismaDoTenant(tenant.id).auditLog.findFirst({ where: { entidade: "TenantModulo" } })
      expect(registro?.antes).toEqual({ ESTOQUE: false, FINANCEIRO: true })
      expect(registro?.depois).toEqual({ ESTOQUE: true, FINANCEIRO: false })
    })
  })

  describe("Pix estático (RF-311)", () => {
    it("grava a chave normalizada e o recebedor, e audita sem expor a chave", async () => {
      const { tenant, user } = await criarTenantDeTeste("Pix")

      await atualizarConfiguracaoDoNegocio(tenant.id, user.id, {
        ...configuracaoBase,
        chavePix: "529.982.247-25",
        pixNomeRecebedor: "Cozinha da Ana",
        pixCidadeRecebedor: "Sao Paulo",
      })

      expect(await obterConfiguracaoDoNegocio(tenant.id)).toMatchObject({
        chavePix: "52998224725",
        pixNomeRecebedor: "Cozinha da Ana",
        pixCidadeRecebedor: "Sao Paulo",
      })
      const auditoria = await prismaDoTenant(tenant.id).auditLog.findMany({ where: { entidade: "Tenant", acao: "ATUALIZAR" } })
      expect(JSON.stringify(auditoria)).not.toContain("52998224725")
    })

    it("campos vazios do recebedor voltam a ser nulos", async () => {
      const { tenant, user } = await criarTenantDeTeste("Pix vazio")
      await atualizarConfiguracaoDoNegocio(tenant.id, user.id, { ...configuracaoBase, pixNomeRecebedor: "Ana", pixCidadeRecebedor: "Campinas" })
      await atualizarConfiguracaoDoNegocio(tenant.id, user.id, { ...configuracaoBase, pixNomeRecebedor: "", pixCidadeRecebedor: "" })

      expect(await obterConfiguracaoDoNegocio(tenant.id)).toMatchObject({ pixNomeRecebedor: null, pixCidadeRecebedor: null })
    })
  })

  describe("isolamento entre tenants", () => {
    it("o tenant B não lê nem altera a configuração do tenant A", async () => {
      const { tenant: a, user: ua } = await criarTenantDeTeste("A")
      const { tenant: b, user: ub } = await criarTenantDeTeste("B")
      await atualizarConfiguracaoDoNegocio(a.id, ua.id, configuracaoBase)

      // Leitura do B nunca traz os dados de A.
      const lidoPorB = await obterConfiguracaoDoNegocio(b.id)
      expect(lidoPorB?.descricao).toBeNull()
      expect(lidoPorB?.chavePix).toBeNull()

      // Escrita do B só atinge o próprio tenant.
      await atualizarConfiguracaoDoNegocio(b.id, ub.id, { ...configuracaoBase, descricao: "Descrição do B", chavePix: "outra-chave" })
      await atualizarModulosDoNegocio(b.id, ub.id, { ...estadoDosModulos("OUTRO"), ESTOQUE: true })

      const aposB = await obterConfiguracaoDoNegocio(a.id)
      expect(aposB?.descricao).toBe("Doces caseiros feitos na hora.")
      expect(aposB?.modulos.ESTOQUE).toBe(false)
      expect(await prismaDoTenant(a.id).tenantModulo.count({ where: { modulo: "ESTOQUE" } })).toBe(0)
    })
  })
})
