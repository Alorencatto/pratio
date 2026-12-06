import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as GET_ETIQUETAS } from "@/app/api/v1/cardapios/[id]/etiquetas/route"
import { GET as GET_ROTULAGEM } from "@/app/api/v1/produtos/[id]/rotulagem/route"
import { POST as POST_PREVIA } from "@/app/api/v1/nutricao/previa/route"
import { env } from "@/lib/config/env"
import { paraDataDoBanco } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { revisarAlergenicosDoProduto } from "@/lib/services/alergenicos"
import { obterCadastroNutricional, sobrescreverNutrientesDoInsumo } from "@/lib/services/insumos-nutricao"
import { explicarNutricao } from "@/lib/services/explicacao-nutricional"
import { recalcularProdutoNutricional, recalcularReceitaNutricional } from "@/lib/services/nutricao"
import { importarLoteNutricional } from "@/lib/services/plataforma/importacao-nutricional"
import { criarProduto } from "@/lib/services/produtos"
import { gerarEtiquetasDoCardapio, gerarFichaDaSemana, resumirEtiquetasDoCardapio } from "@/lib/services/rotulagem-do-cardapio"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["NUTRICAO"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

const lote = {
  fonte: { codigo: "USAVEL", nome: "Fonte usável", versao: "2026-01", url: "https://example.com/usavel", checksum: "sha256:usavel", termosVerificados: true, termosVerificadosEm: "2026-12-02T12:00:00.000Z", atribuicao: "Fixture." },
  alimentos: [{ codigoFonte: "USA-001", nome: "Base usável", baseNutricional: "CRU" as const, nutrientes: [
    { chave: "calorias", valor: "100", estado: "CONHECIDO" as const, unidade: "KCAL" as const },
    { chave: "proteinas", valor: "10", estado: "CONHECIDO" as const, unidade: "G" as const },
  ] }],
} as const

function requisicao(method: string, path: string, corpo?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), { method, headers: { Origin: origem }, body: corpo === undefined ? undefined : JSON.stringify(corpo) })
}

describe("módulo nutricional utilizável", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("cadastra nutriente sem referência e lê autor do override no AuditLog", async () => {
    const { tenant, user } = await criarTenantDeTeste("Cadastro")
    const insumo = await prisma.insumo.create({ data: { tenantId: tenant.id, nome: "Sem referência", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1 } })
    const vazio = await obterCadastroNutricional(tenant.id, insumo.id)
    expect(vazio.referencia).toBeNull()
    expect(vazio.conhecidos).toBe(0)
    expect(vazio.nutrientes.every((item) => item.origem === "AUSENTE" && item.estado === "DESCONHECIDO")).toBe(true)

    const calorias = vazio.nutrientes.find((item) => item.chave === "calorias")
    expect(calorias).toBeTruthy()
    await sobrescreverNutrientesDoInsumo(tenant.id, user.id, insumo.id, {
      nutrientes: [{ nutrienteId: calorias!.nutrienteId, valor: 90, estado: "CONHECIDO", unidade: "KCAL" }],
    })
    const gravado = await obterCadastroNutricional(tenant.id, insumo.id)
    expect(gravado.nutrientes.find((item) => item.chave === "calorias")).toMatchObject({
      origem: "OVERRIDE",
      valor: "90.000",
      overrideAutor: user.nome,
    })
  })

  it("RF-1006: deriva porções do peso e da porção e usa no cálculo nutricional", async () => {
    const { tenant, user } = await criarTenantDeTeste("Porções")
    await prisma.tenantModulo.create({ data: { tenantId: tenant.id, modulo: "NUTRICAO", ativo: true } })
    const importado = await importarLoteNutricional(lote, { checksumCalculado: lote.fonte.checksum })
    const insumo = await prisma.insumo.create({ data: { tenantId: tenant.id, nome: "Base porção", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1, alimentoReferenciaId: importado.alimentoIds[0] } })
    const produtoId = await criarProduto(tenant.id, user.id, {
      nome: "Marmita 400 g", tipo: "MARMITA", categoriaId: null, rotuloUnidadeVenda: "un", ativo: true,
      pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: "G", porcoesPorEmbalagem: null,
      itens: [{ insumoId: insumo.id, receitaId: null, quantidade: 400, unidade: "G", ordem: 0 }],
    })
    expect((await prisma.produto.findUniqueOrThrow({ where: { id: produtoId } })).porcoesPorEmbalagem?.toNumber()).toBe(2)
    expect((await prisma.calculoNutricional.findFirstOrThrow({ where: { produtoId } })).porcoes?.toNumber()).toBe(2)

    Object.assign(sessao, { tenantId: tenant.id, userId: user.id, papel: "DONO", modulos: ["NUTRICAO"] })
    const prontidao = await GET_ROTULAGEM(requisicao("GET", `/api/v1/produtos/${produtoId}/rotulagem`), { params: Promise.resolve({ id: produtoId }) })
    expect(prontidao.status).toBe(200)
    const corpo = await prontidao.json() as { bloqueios: Array<{ codigo: string }> }
    expect(corpo.bloqueios.map((item) => item.codigo)).not.toContain("PORCOES_AUSENTES")
  })

  it("recalcula receita e produto depois do override e explica o preparo", async () => {
    const { tenant, user } = await criarTenantDeTeste("Cascata")
    const importado = await importarLoteNutricional(lote, { checksumCalculado: lote.fonte.checksum })
    const insumo = await prisma.insumo.create({ data: { tenantId: tenant.id, nome: "Base", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1, alimentoReferenciaId: importado.alimentoIds[0], fatorCorrecao: 1, fatorCoccao: 1 } })
    const receita = await prisma.receita.create({ data: { tenantId: tenant.id, nome: "Receita base", rendimentoQtde: 100, rendimentoUnidade: "G" } })
    await prisma.receitaItem.create({ data: { tenantId: tenant.id, receitaId: receita.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    const produto = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Produto base", precoVendaCentavos: 1000, pesoLiquidoG: 100, porcoesPorEmbalagem: 1 } })
    await prisma.produtoItem.create({ data: { tenantId: tenant.id, produtoId: produto.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    await recalcularReceitaNutricional(tenant.id, receita.id)
    await recalcularProdutoNutricional(tenant.id, produto.id)

    const calorias = await prisma.nutriente.findUniqueOrThrow({ where: { chave: "calorias" } })
    await sobrescreverNutrientesDoInsumo(tenant.id, user.id, insumo.id, {
      nutrientes: [{ nutrienteId: calorias.id, valor: 40, estado: "CONHECIDO", unidade: "KCAL" }],
    })
    const receitaDepois = await prisma.calculoNutricional.findFirstOrThrow({ where: { receitaId: receita.id }, include: { nutrientes: { include: { nutriente: true } } } })
    const produtoDepois = await prisma.calculoNutricional.findFirstOrThrow({ where: { produtoId: produto.id }, include: { nutrientes: { include: { nutriente: true } } } })
    expect(receitaDepois.nutrientes.find((item) => item.nutriente.chave === "calorias")?.valorPorPorcao?.toFixed(3)).toBe("40.000")
    expect(produtoDepois.nutrientes.find((item) => item.nutriente.chave === "calorias")?.valorPorPorcao?.toFixed(3)).toBe("40.000")

    await prisma.insumo.update({ where: { id: insumo.id }, data: { fatorCorrecao: 1.2, fatorCoccao: 2.5 } })
    const explicacao = await explicarNutricao(tenant.id, "receita", receita.id)
    expect(explicacao.preparo[0]?.texto).toContain("100 g crus ÷ 1,2 de correção × 2,5 de cocção")
  })

  it("a prévia não grava cálculo e a etiqueta em lote omite o item incompleto", async () => {
    const { tenant, user } = await criarTenantDeTeste("Prévia")
    const outro = await criarTenantDeTeste("Outro")
    const completo = {
      ...lote,
      fonte: { ...lote.fonte, codigo: "USAVEL_COMPLETO", checksum: "sha256:usavel-completo" },
      alimentos: [{ ...lote.alimentos[0], nutrientes: [
        ...lote.alimentos[0].nutrientes,
        { chave: "carboidratos", valor: "20", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "acucares_totais", valor: "2", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "acucares_adicionados", valor: "1", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "gorduras", valor: "4", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "gorduras_saturadas", valor: "1", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "gorduras_trans", valor: "1", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "fibras", valor: "2", estado: "CONHECIDO" as const, unidade: "G" as const },
        { chave: "sodio", valor: "50", estado: "CONHECIDO" as const, unidade: "MG" as const },
      ] }],
    }
    const importado = await importarLoteNutricional(completo, { checksumCalculado: completo.fonte.checksum })
    const insumo = await prisma.insumo.create({ data: { tenantId: tenant.id, nome: "Base prévia", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1, alimentoReferenciaId: importado.alimentoIds[0] } })
    await prisma.tenant.update({ where: { id: tenant.id }, data: { documento: "12.345.678/0001-90" } })
    const pronto = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Produto pronto", precoVendaCentavos: 1000, tipo: "MARMITA", validadeDias: 3, pesoLiquidoG: 100, porcoesPorEmbalagem: 1, porcaoQuantidade: 100, porcaoUnidade: "G", medidaCaseira: "1 pote" } })
    await prisma.produtoItem.create({ data: { tenantId: tenant.id, produtoId: pronto.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    await revisarAlergenicosDoProduto(tenant.id, user.id, pronto.id, { ingredientes: ["Base prévia"], alergenicos: [{ chave: "TRIGO", estado: "NAO_CONTEM" }] })
    const pulado = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Produto pulado", precoVendaCentavos: 800 } })
    await recalcularProdutoNutricional(tenant.id, pronto.id)
    const antes = await prisma.calculoNutricional.count({ where: { tenantId: tenant.id } })
    const caloriasAntes = await prisma.calculoNutricionalNutriente.findFirstOrThrow({ where: { calculo: { produtoId: pronto.id }, nutriente: { chave: "calorias" } } })

    Object.assign(sessao, { tenantId: tenant.id, userId: user.id, papel: "DONO", modulos: ["NUTRICAO"] })
    const semParams = { params: Promise.resolve({}) }
    const previa = await POST_PREVIA(requisicao("POST", "/api/v1/nutricao/previa", {
      tipo: "produto", id: pronto.id, pesoLiquidoG: 100, porcoes: 1,
      itens: [{ insumoId: insumo.id, quantidade: 200, unidade: "G" }],
    }), semParams)
    expect(previa.status).toBe(200)
    const corpo = await previa.json() as { linhas: Array<{ chave: string; atual: { valor: string } | null; proposto: { valor: string } | null }> }
    expect(corpo.linhas.find((item) => item.chave === "calorias")).toMatchObject({ atual: { valor: "100.000" }, proposto: { valor: "200.000" } })
    expect(await prisma.calculoNutricional.count({ where: { tenantId: tenant.id } })).toBe(antes)
    const caloriasDepois = await prisma.calculoNutricionalNutriente.findFirstOrThrow({ where: { id: caloriasAntes.id } })
    expect(caloriasDepois.valorPorPorcao?.toFixed(3)).toBe("100.000")

    const menu = await prisma.cardapio.create({ data: { tenantId: tenant.id, titulo: "Semana", dataInicio: paraDataDoBanco("2026-12-01"), dataFim: paraDataDoBanco("2026-12-07") } })
    await prisma.cardapioItem.create({ data: { tenantId: tenant.id, cardapioId: menu.id, produtoId: pronto.id } })
    await prisma.cardapioItem.create({ data: { tenantId: tenant.id, cardapioId: menu.id, produtoId: pulado.id } })
    const resumo = await resumirEtiquetasDoCardapio(tenant.id, menu.id)
    expect(resumo.prontas.map((item) => item.nome)).toEqual(["Produto pronto"])
    expect(resumo.puladas.map((item) => item.nome)).toEqual(["Produto pulado"])
    const lotePdf = await gerarEtiquetasDoCardapio(tenant.id, menu.id)
    const texto = new TextDecoder().decode(lotePdf.pdf)
    expect(texto).toContain("%PDF")
    expect(texto).toContain("Produto pronto")
    expect(texto).not.toContain("Produto pulado")

    const ficha = new TextDecoder().decode((await gerarFichaDaSemana(tenant.id, menu.id)).pdf)
    expect(ficha).toContain("desconhecido")
    expect(ficha).toContain("Produto pulado")

    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id })
    expect((await GET_ETIQUETAS(requisicao("GET", `/api/v1/cardapios/${menu.id}/etiquetas`), { params: Promise.resolve({ id: menu.id }) })).status).toBe(404)
    const previaAlheia = await POST_PREVIA(requisicao("POST", "/api/v1/nutricao/previa", {
      tipo: "produto", id: pronto.id, itens: [{ insumoId: insumo.id, quantidade: 100, unidade: "G" }],
    }), semParams)
    const alheia = await previaAlheia.json() as { linhas: Array<{ chave: string; proposto: { valor: string } | null }> }
    expect(alheia.linhas.find((item) => item.chave === "calorias")?.proposto).toBeNull()
  })
})
