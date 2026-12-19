import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { criarInsumo } from "@/lib/services/insumos"
import { criarProduto, obterProduto } from "@/lib/services/produtos"
import { criarReceita, obterReceita } from "@/lib/services/receitas"
import {
  aplicarRendimentoMedioNaFicha,
  obterResumoRendimentoDaReceita,
  registrarRendimentos,
} from "@/lib/services/rendimento-real"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const insumo = (nome: string) => ({
  nome, tipo: "INGREDIENTE" as const, categoriaId: null, unidadeEntrada: "G" as const,
  embalagemQuantidade: 500, embalagemPrecoCentavos: 250, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
})

describe("rendimento real por receita (#204)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("registra o real, calcula a média e só atualiza a ficha com confirmação", async () => {
    const a = await criarTenantDeTeste("Rendimento A")
    const b = await criarTenantDeTeste("Rendimento B")
    const farinha = await criarInsumo(a.tenant.id, a.user.id, insumo("Farinha"))
    const receitaId = await criarReceita(a.tenant.id, a.user.id, {
      nome: "Massa", rendimentoQtde: 10, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true,
      itens: [{ insumoId: farinha, subReceitaId: null, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 }],
    })
    const produtoId = await criarProduto(a.tenant.id, a.user.id, {
      nome: "Pão", tipo: "OUTRO", categoriaId: null, rotuloUnidadeVenda: "un", precoVendaCentavos: 1000, ativo: true,
      itens: [{ receitaId, insumoId: null, quantidade: 1, unidade: "UN", ordem: 0 }],
    })
    const custoAntes = (await obterReceita(a.tenant.id, receitaId, true))!.custoPorRendimentoCentavos!
    const produtoAntes = (await obterProduto(a.tenant.id, produtoId, true))!.custoTotalCentavos!

    await registrarRendimentos(a.tenant.id, a.user.id, {
      data: "2026-12-19",
      producao: [{ produtoId, quantidade: 10 }],
      itens: [{ receitaId, qtdeReal: 9.2 }],
    })
    expect((await obterReceita(a.tenant.id, receitaId, true))!.rendimentoQtde).toBe(10)

    const resumo = await obterResumoRendimentoDaReceita(a.tenant.id, receitaId)
    expect(resumo.mediaObservada).toBeCloseTo(9.2)
    expect(resumo.alerta).toBe(false)
    expect(JSON.stringify(resumo)).not.toMatch(/custo|margem|Centavos/i)

    await expect(obterResumoRendimentoDaReceita(b.tenant.id, receitaId)).rejects.toMatchObject({ status: 404 })
    expect(await prismaDoTenant(b.tenant.id).rendimentoRegistrado.findMany()).toHaveLength(0)

    await aplicarRendimentoMedioNaFicha(a.tenant.id, a.user.id, receitaId)
    const depois = await obterReceita(a.tenant.id, receitaId, true)
    expect(depois!.rendimentoQtde).toBeCloseTo(9.2)
    expect(depois!.custoPorRendimentoCentavos!).toBeGreaterThan(custoAntes)
    expect((await obterProduto(a.tenant.id, produtoId, true))!.custoTotalCentavos!).toBeGreaterThan(produtoAntes)
    expect(await prismaDoTenant(a.tenant.id).receitaVersao.count({ where: { receitaId } })).toBe(1)
  })
})
