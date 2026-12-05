import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import type { DadosInsumo } from "@/lib/schemas/insumo"
import type { DadosProduto } from "@/lib/schemas/produto"
import type { DadosReceita } from "@/lib/schemas/receita"
import { atualizarInsumo, criarInsumo } from "@/lib/services/insumos"
import { obterPainelDeHoje } from "@/lib/services/hoje"
import { criarProduto, recalcularProduto } from "@/lib/services/produtos"
import { criarReceita } from "@/lib/services/receitas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const dadosInsumo = (nome: string, preco = 250): DadosInsumo => ({
  nome,
  tipo: "INGREDIENTE",
  categoriaId: null,
  unidadeEntrada: "G",
  embalagemQuantidade: 500,
  embalagemPrecoCentavos: preco,
  fatorCorrecao: 1,
  fatorCoccao: 1,
  ativo: true,
})

const dadosReceita = (nome: string, insumoId: string): DadosReceita => ({
  nome,
  rendimentoQtde: 10,
  rendimentoUnidade: "UN",
  perdaPercent: 0,
  ativo: true,
  itens: [{ insumoId, subReceitaId: null, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 }],
})

const dadosProduto = (receitaId: string, embalagemId: string): DadosProduto => ({
  nome: "Bolo individual",
  tipo: "DOCE",
  categoriaId: null,
  rotuloUnidadeVenda: "un",
  tempoPreparoMin: 6,
  ativo: true,
  itens: [
    { receitaId, insumoId: null, quantidade: 1, unidade: "UN", ordem: 0 },
    { receitaId: null, insumoId: embalagemId, quantidade: 1, unidade: "UN", ordem: 1 },
  ],
})

/** Replica a rota POST /alertas-inflacao/[id]/dispensar. */
async function dispensarAlerta(tenantId: string, alertaId: string) {
  await prismaDoTenant(tenantId).alertaInflacaoInsumo.updateMany({
    where: { id: alertaId, dispensadoEm: null },
    data: { dispensadoEm: new Date() },
  })
  return { dispensado: true as const }
}

describe("alertas de inflação de insumos (#123)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("cria alerta quando o custo sobe acima do limite e inclui produtos impactados", async () => {
    const { tenant, user } = await criarTenantDeTeste("Alerta Alta")
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha", 250))
    const caixa = await criarInsumo(tenant.id, user.id, {
      ...dadosInsumo("Caixa"),
      tipo: "EMBALAGEM",
      unidadeEntrada: "UN",
      embalagemQuantidade: 1,
      embalagemPrecoCentavos: 150,
    })
    const receita = await criarReceita(tenant.id, user.id, dadosReceita("Massa", farinha))
    const produtoId = await criarProduto(tenant.id, user.id, dadosProduto(receita, caixa))

    await atualizarInsumo(tenant.id, user.id, farinha, dadosInsumo("Farinha", 300))

    const alertas = await prismaDoTenant(tenant.id).alertaInflacaoInsumo.findMany()
    expect(alertas).toHaveLength(1)
    const dados = alertas[0]!.dados as {
      insumos: { percentual: number }[]
      produtos: { id: string; precoSugeridoCentavos?: number; precoAtualCentavos?: number }[]
    }
    expect(dados.insumos[0]?.percentual).toBeGreaterThan(10)
    expect(dados.produtos.some((p) => p.id === produtoId)).toBe(true)
    expect(dados.produtos[0]?.precoSugeridoCentavos).toEqual(expect.any(Number))
    expect(dados.produtos[0]?.precoAtualCentavos).toEqual(expect.any(Number))
  })

  it("não cria alerta quando a alta é igual ou abaixo do limite", async () => {
    const { tenant, user } = await criarTenantDeTeste("Alerta Limite")
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha", 250))
    // 10% exato — a regra exige exceder o limite
    await atualizarInsumo(tenant.id, user.id, farinha, dadosInsumo("Farinha", 275))
    expect(await prismaDoTenant(tenant.id).alertaInflacaoInsumo.count()).toBe(0)
  })

  it("não cria alerta quando a unidade base dos dois últimos históricos difere", async () => {
    const { tenant, user } = await criarTenantDeTeste("Alerta Unidade")
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha", 250))
    await prisma.insumoPrecoHistorico.create({
      data: {
        tenantId: tenant.id,
        insumoId: farinha,
        custoPorUnidadeBaseCentavos: "2",
        unidadeBase: "ML",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 2000,
        origem: "MANUAL",
      },
    })
    await atualizarInsumo(tenant.id, user.id, farinha, dadosInsumo("Farinha", 500))
    expect(await prismaDoTenant(tenant.id).alertaInflacaoInsumo.count()).toBe(0)
  })

  it("tenant B não dispensa alerta do tenant A; resposta idempotente sem efeito", async () => {
    const a = await criarTenantDeTeste("Alerta A")
    const b = await criarTenantDeTeste("Alerta B")
    const farinha = await criarInsumo(a.tenant.id, a.user.id, dadosInsumo("Farinha", 250))
    await atualizarInsumo(a.tenant.id, a.user.id, farinha, dadosInsumo("Farinha", 300))
    const alerta = await prismaDoTenant(a.tenant.id).alertaInflacaoInsumo.findFirstOrThrow()

    const resposta = await dispensarAlerta(b.tenant.id, alerta.id)
    expect(resposta).toEqual({ dispensado: true })

    const intacto = await prisma.alertaInflacaoInsumo.findUniqueOrThrow({ where: { id: alerta.id } })
    expect(intacto.dispensadoEm).toBeNull()
    expect(intacto.tenantId).toBe(a.tenant.id)

    await dispensarAlerta(a.tenant.id, alerta.id)
    const dispensado = await prisma.alertaInflacaoInsumo.findUniqueOrThrow({ where: { id: alerta.id } })
    expect(dispensado.dispensadoEm).not.toBeNull()
  })

  it("aplicar preço sugerido atualiza venda, zera precoManual e audita ALTERAR_PRECO", async () => {
    const { tenant, user } = await criarTenantDeTeste("Aplicar Preco")
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha", 250))
    const caixa = await criarInsumo(tenant.id, user.id, {
      ...dadosInsumo("Caixa"),
      tipo: "EMBALAGEM",
      unidadeEntrada: "UN",
      embalagemQuantidade: 1,
      embalagemPrecoCentavos: 150,
    })
    const receita = await criarReceita(tenant.id, user.id, dadosReceita("Massa", farinha))
    const produtoId = await criarProduto(tenant.id, user.id, {
      ...dadosProduto(receita, caixa),
      precoVendaCentavos: 500,
    })
    await prismaDoTenant(tenant.id).produto.update({
      where: { id: produtoId },
      data: { precoManual: true, precoVendaCentavos: 500 },
    })

    const resultado = await recalcularProduto(tenant.id, user.id, produtoId, true)
    const produto = await prismaDoTenant(tenant.id).produto.findUniqueOrThrow({
      where: { id: produtoId },
      select: { precoVendaCentavos: true, precoManual: true, precoSugeridoCentavos: true },
    })
    expect(produto.precoVendaCentavos).toBe(resultado.precoSugeridoCentavos)
    expect(produto.precoManual).toBe(false)
    expect(produto.precoSugeridoCentavos).toBe(resultado.precoSugeridoCentavos)

    const audit = await prismaDoTenant(tenant.id).auditLog.findFirst({
      where: { entidade: "Produto", entidadeId: produtoId, acao: "ALTERAR_PRECO" },
      orderBy: { createdAt: "desc" },
    })
    expect(audit?.antes).toMatchObject({ precoVendaCentavos: 500 })
    expect(audit?.depois).toMatchObject({ precoVendaCentavos: resultado.precoSugeridoCentavos })
  })

  it("Cozinha e Atendente não recebem alertas no painel de Hoje", async () => {
    const { tenant, user } = await criarTenantDeTeste("Painel Alerta")
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha", 250))
    await atualizarInsumo(tenant.id, user.id, farinha, dadosInsumo("Farinha", 300))
    expect(await prismaDoTenant(tenant.id).alertaInflacaoInsumo.count()).toBe(1)

    const hoje = "2026-12-05" as const
    const dono = await obterPainelDeHoje(tenant.id, "DONO", hoje)
    expect(dono.alertasInflacao?.length).toBe(1)

    const cozinha = await obterPainelDeHoje(tenant.id, "COZINHA", hoje)
    expect(cozinha.alertasInflacao).toBeUndefined()

    const atendente = await obterPainelDeHoje(tenant.id, "ATENDENTE", hoje)
    expect(atendente.alertasInflacao).toBeUndefined()
  })
})
