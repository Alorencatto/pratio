import { afterAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { paraDataDoBanco } from "@/lib/domain/datas"
import { importarLoteNutricional } from "@/lib/services/plataforma/importacao-nutricional"
import { recalcularProdutoNutricional } from "@/lib/services/nutricao"
import { obterVitrinePublica } from "@/lib/services/vitrine-publica"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const loteCompleto = {
  fonte: { codigo: "PUBLICA_NUTRICAO", nome: "Fonte pública sintética", versao: "2026-01", url: "https://example.com/publica", checksum: "sha256:publica", termosVerificados: true, termosVerificadosEm: "2026-12-02T12:00:00.000Z", atribuicao: "Fixture sintética." },
  alimentos: [{ codigoFonte: "PUB-001", nome: "Alimento público", baseNutricional: "CRU" as const, nutrientes: [
    { chave: "calorias", valor: "100", estado: "CONHECIDO" as const, unidade: "KCAL" as const },
    { chave: "proteinas", valor: "10", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "carboidratos", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "gorduras", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "fibras", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "sodio", valor: "0", estado: "CONHECIDO" as const, unidade: "MG" as const },
  ] }],
} as const

describe("nutrição na vitrine pública (RF-1001)", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("publica somente resultado completo e atual", async () => {
    const { tenant } = await criarTenantDeTeste("Vitrine nutricional")
    const importado = await importarLoteNutricional(loteCompleto, { checksumCalculado: loteCompleto.fonte.checksum })
    const insumo = await prisma.insumo.create({ data: { tenantId: tenant.id, nome: "Ingrediente público", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1, alimentoReferenciaId: importado.alimentoIds[0] } })
    const produto = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Produto público", precoVendaCentavos: 1000, pesoLiquidoG: 100, porcoesPorEmbalagem: 1, exibirNutricional: true, porcaoQuantidade: 100, porcaoUnidade: "G", medidaCaseira: "1 embalagem" } })
    await prisma.produtoItem.create({ data: { tenantId: tenant.id, produtoId: produto.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    await recalcularProdutoNutricional(tenant.id, produto.id)
    const menu = await prisma.cardapio.create({ data: { tenantId: tenant.id, titulo: "Menu público", dataInicio: paraDataDoBanco("2026-12-01"), dataFim: paraDataDoBanco("2026-12-07"), publicado: true } })
    await prisma.cardapioItem.create({ data: { tenantId: tenant.id, cardapioId: menu.id, produtoId: produto.id } })

    const atual = await obterVitrinePublica(tenant.slug)
    expect(atual?.cardapio?.itens[0]?.nutricao).toMatchObject({ porcaoUnidade: "G", selos: ["ALTO_EM_PROTEINA"] })
    expect(atual?.cardapio?.itens[0]?.alergenicos).toEqual({ revisado: false, contem: [], podeConter: [] })

    await prisma.calculoNutricional.update({ where: { produtoId: produto.id }, data: { estado: "DESATUALIZADO" } })
    const desatualizada = await obterVitrinePublica(tenant.slug)
    expect(desatualizada?.cardapio?.itens[0]?.nutricao).toBeNull()
  })
})
