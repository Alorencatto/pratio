import { afterAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { importarLoteNutricional } from "@/lib/services/plataforma/importacao-nutricional"
import { sobrescreverNutrientesDoInsumo } from "@/lib/services/insumos-nutricao"
import { garantirCalculoNutricionalDoProduto } from "@/lib/services/garantir-calculo-nutricional"
import { recalcularProdutoNutricional } from "@/lib/services/nutricao"
import { atualizarProduto } from "@/lib/services/produtos"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const loteCompleto = {
  fonte: {
    codigo: "SINTETICA_RECALC",
    nome: "Fonte sintética de recálculo",
    versao: "2026-01",
    url: "https://example.com/recalc",
    checksum: "sha256:recalc",
    termosVerificados: true,
    termosVerificadosEm: "2026-12-02T12:00:00.000Z",
    atribuicao: "Fixture sintética.",
  },
  alimentos: [
    {
      codigoFonte: "REC-001",
      nome: "Ingrediente recálculo",
      baseNutricional: "CRU" as const,
      nutrientes: [
        { chave: "calorias", valor: "100", estado: "CONHECIDO" as const, unidade: "KCAL" as const },
        { chave: "proteinas", valor: "10", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "carboidratos", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "gorduras", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "fibras", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "sodio", valor: "0", estado: "CONHECIDO" as const, unidade: "MG" as const },
      ],
    },
  ],
} as const

describe("recálculo nutricional de produto", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  async function cenario() {
    const { tenant, user } = await criarTenantDeTeste("Recálculo")
    const importado = await importarLoteNutricional(loteCompleto, { checksumCalculado: loteCompleto.fonte.checksum })
    const referenciaId = importado.alimentoIds[0] as string
    const insumo = await prisma.insumo.create({
      data: {
        tenantId: tenant.id,
        nome: "Ingrediente",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 100,
        custoPorUnidadeBaseCentavos: 0.1,
        alimentoReferenciaId: referenciaId,
        fatorCorrecao: 1,
        fatorCoccao: 1,
      },
    })
    const produto = await prisma.produto.create({
      data: { tenantId: tenant.id, nome: "Produto", precoVendaCentavos: 1000, pesoLiquidoG: 100, porcoesPorEmbalagem: 1 },
    })
    await prisma.produtoItem.create({ data: { tenantId: tenant.id, produtoId: produto.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    return { tenant, user, insumo, produto }
  }

  it("recalcula composição, referência e fator, e deixa preço fora do hash nutricional", async () => {
    const { tenant, insumo, produto } = await cenario()
    const primeira = await recalcularProdutoNutricional(tenant.id, produto.id)
    const segunda = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(segunda.hashEntrada).toBe(primeira.hashEntrada)
    expect(segunda.estado).toBe("COMPLETO")
    expect(segunda.nutrientes.find((n) => n.chave === "calorias")?.valorPorPorcao).toBe("100.000")

    const referencia = await prisma.alimentoReferencia.findFirstOrThrow({ where: { fonte: loteCompleto.fonte.codigo } })
    const calorias = await prisma.nutriente.findUniqueOrThrow({ where: { chave: "calorias" } })
    await prisma.alimentoReferenciaNutriente.update({
      where: { alimentoReferenciaId_nutrienteId: { alimentoReferenciaId: referencia.id, nutrienteId: calorias.id } },
      data: { valor: 120 },
    })
    const depoisDaReferencia = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(depoisDaReferencia.hashEntrada).not.toBe(primeira.hashEntrada)
    expect(depoisDaReferencia.nutrientes.find((n) => n.chave === "calorias")?.valorPorPorcao).toBe("120.000")

    await prisma.produto.update({ where: { id: produto.id }, data: { precoVendaCentavos: 1200 } })
    const depoisDoPreco = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(depoisDoPreco.hashEntrada).toBe(depoisDaReferencia.hashEntrada)

    await prisma.produtoItem.updateMany({ where: { produtoId: produto.id }, data: { quantidade: 200 } })
    await prisma.produto.update({ where: { id: produto.id }, data: { pesoLiquidoG: 200 } })
    const depoisDaQuantidade = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(depoisDaQuantidade.hashEntrada).not.toBe(depoisDaReferencia.hashEntrada)
    expect(depoisDaQuantidade.nutrientes.find((n) => n.chave === "calorias")?.valorPorPorcao).toBe("240.000")

    await prisma.insumo.update({ where: { id: insumo.id }, data: { fatorCorrecao: 2 } })
    const depoisDoFator = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(depoisDoFator.nutrientes.find((n) => n.chave === "calorias")?.valorPorPorcao).toBe("120.000")

    await prisma.insumo.update({ where: { id: insumo.id }, data: { fatorCoccao: 2 } })
    const depoisDaCoccao = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(depoisDaCoccao.hashEntrada).not.toBe(depoisDoFator.hashEntrada)

    await prisma.insumoNutriente.create({
      data: { tenantId: tenant.id, insumoId: insumo.id, nutrienteId: calorias.id, valor: 50, estado: "CONHECIDO", unidade: "KCAL", origem: "OVERRIDE" },
    })
    const depoisDoOverride = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(depoisDoOverride.nutrientes.find((n) => n.chave === "calorias")?.valorPorPorcao).toBe("50.000")
  })

  it("persiste incompleto quando a referência fica sem um nutriente", async () => {
    const { tenant, produto } = await cenario()
    const referencia = await prisma.alimentoReferencia.findFirstOrThrow({ where: { fonte: loteCompleto.fonte.codigo } })
    const proteina = await prisma.nutriente.findUniqueOrThrow({ where: { chave: "proteinas" } })
    await prisma.alimentoReferenciaNutriente.update({
      where: { alimentoReferenciaId_nutrienteId: { alimentoReferenciaId: referencia.id, nutrienteId: proteina.id } },
      data: { valor: null, estado: "DESCONHECIDO" },
    })

    const resultado = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(resultado.estado).toBe("INCOMPLETO")
    expect(resultado.faltantes).toContain("proteinas")
    expect(resultado.nutrientes.find((n) => n.chave === "proteinas")?.valorPorPorcao).toBeNull()
  })

  it("trata nutriente ausente como desconhecido, nunca como zero", async () => {
    const { tenant, produto } = await cenario()
    const referencia = await prisma.alimentoReferencia.findFirstOrThrow({ where: { fonte: loteCompleto.fonte.codigo } })
    const proteina = await prisma.nutriente.findUniqueOrThrow({ where: { chave: "proteinas" } })
    await prisma.alimentoReferenciaNutriente.delete({
      where: { alimentoReferenciaId_nutrienteId: { alimentoReferenciaId: referencia.id, nutrienteId: proteina.id } },
    })

    const resultado = await recalcularProdutoNutricional(tenant.id, produto.id)
    const proteinaCalculada = resultado.nutrientes.find((n) => n.chave === "proteinas")
    expect(resultado.estado).toBe("INCOMPLETO")
    expect(resultado.faltantes).toContain("proteinas")
    expect(proteinaCalculada?.estado).toBe("DESCONHECIDO")
    expect(proteinaCalculada?.valorPorPorcao).toBeNull()
  })

  it("expande uma receita no cálculo do produto", async () => {
    const { tenant, insumo } = await cenario()
    const receita = await prisma.receita.create({
      data: { tenantId: tenant.id, nome: "Receita nutricional", rendimentoQtde: 100, rendimentoUnidade: "G" },
    })
    await prisma.receitaItem.create({ data: { tenantId: tenant.id, receitaId: receita.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    const produto = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Produto de receita", precoVendaCentavos: 1000, pesoLiquidoG: 100, porcoesPorEmbalagem: 1 } })
    await prisma.produtoItem.create({ data: { tenantId: tenant.id, produtoId: produto.id, receitaId: receita.id, quantidade: 100, unidade: "G" } })

    const resultado = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(resultado.estado).toBe("COMPLETO")
    expect(resultado.nutrientes.find((n) => n.chave === "calorias")?.valorPorPorcao).toBe("100.000")
  })

  it("ignora embalagem na composição nutricional", async () => {
    const { tenant, produto } = await cenario()
    const embalagem = await prisma.insumo.create({
      data: {
        tenantId: tenant.id,
        nome: "Marmita",
        tipo: "EMBALAGEM",
        unidadeBase: "UN",
        embalagemQtde: 100,
        embalagemPrecoCentavos: 12000,
        custoPorUnidadeBaseCentavos: 120,
      },
    })
    await prisma.produtoItem.create({ data: { tenantId: tenant.id, produtoId: produto.id, insumoId: embalagem.id, quantidade: 1, unidade: "UN" } })

    const resultado = await recalcularProdutoNutricional(tenant.id, produto.id)
    expect(resultado.estado).toBe("COMPLETO")
    expect(resultado.nutrientes.find((n) => n.chave === "calorias")?.valorPorPorcao).toBe("100.000")
  })

  it("marca o cálculo como desatualizado ao alterar um override", async () => {
    const { tenant, user, insumo, produto } = await cenario()
    await recalcularProdutoNutricional(tenant.id, produto.id)
    const calorias = await prisma.nutriente.findUniqueOrThrow({ where: { chave: "calorias" } })
    await sobrescreverNutrientesDoInsumo(tenant.id, user.id, insumo.id, {
      nutrientes: [{ nutrienteId: calorias.id, valor: 50, estado: "CONHECIDO", unidade: "KCAL" }],
    })
    const calculo = await prisma.calculoNutricional.findUniqueOrThrow({ where: { produtoId: produto.id } })
    expect(calculo.estado).toBe("DESATUALIZADO")
  })

  it("recalcula o cache ao salvar o produto com o módulo NUTRICAO ativo", async () => {
    const { tenant, user, insumo, produto } = await cenario()
    await prisma.tenantModulo.create({ data: { tenantId: tenant.id, modulo: "NUTRICAO", ativo: true } })
    await recalcularProdutoNutricional(tenant.id, produto.id)
    await atualizarProduto(tenant.id, user.id, produto.id, {
      nome: "Produto",
      tipo: "OUTRO",
      categoriaId: null,
      rotuloUnidadeVenda: "un",
      ativo: true,
      pesoLiquidoG: 100,
      porcoesPorEmbalagem: 1,
      itens: [{ insumoId: insumo.id, receitaId: null, quantidade: 100, unidade: "G", ordem: 0 }],
    })
    const calculo = await prisma.calculoNutricional.findUniqueOrThrow({ where: { produtoId: produto.id } })
    expect(calculo.estado).not.toBe("DESATUALIZADO")
  })

  it("cura DESATUALIZADO ao garantir o cálculo do produto", async () => {
    const { tenant, produto } = await cenario()
    await recalcularProdutoNutricional(tenant.id, produto.id)
    await prisma.calculoNutricional.update({ where: { produtoId: produto.id }, data: { estado: "DESATUALIZADO" } })
    const atualizado = await garantirCalculoNutricionalDoProduto(tenant.id, produto.id)
    expect(atualizado?.estado).toBe("COMPLETO")
    const persistido = await prisma.calculoNutricional.findUniqueOrThrow({ where: { produtoId: produto.id } })
    expect(persistido.estado).toBe("COMPLETO")
  })
})
