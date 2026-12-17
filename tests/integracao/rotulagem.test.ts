import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as GET_ETIQUETA } from "@/app/api/v1/produtos/[id]/etiqueta-pdf/route"
import { GET as GET_FICHA } from "@/app/api/v1/produtos/[id]/ficha-pdf/route"
import { GET as GET_ROTULAGEM } from "@/app/api/v1/produtos/[id]/rotulagem/route"
import { env } from "@/lib/config/env"
import { paraDataDoBanco } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { revisarAlergenicosDoProduto } from "@/lib/services/alergenicos"
import { registrarMovimentacaoManual } from "@/lib/services/estoque-insumos"
import { recalcularProdutoNutricional } from "@/lib/services/nutricao"
import { atualizarOrdem } from "@/lib/services/ordens-producao"
import { esquemaAtualizarOrdem } from "@/lib/schemas/producao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["NUTRICAO"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

const loteCompleto = {
  fonte: { codigo: "ROTULAGEM_FIXTURE", nome: "Fonte sintética de rotulagem", versao: "2026-01", url: "https://example.com/rotulagem", checksum: "sha256:rotulagem", termosVerificados: true, termosVerificadosEm: "2026-12-02T12:00:00.000Z", atribuicao: "Fixture sintética para testes." },
  alimentos: [{ codigoFonte: "ROT-001", nome: "Ingrediente completo", baseNutricional: "CRU" as const, nutrientes: [
    { chave: "calorias", valor: "100", estado: "CONHECIDO" as const, unidade: "KCAL" as const },
    { chave: "carboidratos", valor: "20", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "acucares_totais", valor: "2", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "acucares_adicionados", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "proteinas", valor: "10", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "gorduras", valor: "4", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "gorduras_saturadas", valor: "1", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "gorduras_trans", valor: "0", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "fibras", valor: "2", estado: "CONHECIDO" as const, unidade: "G" as const },
    { chave: "sodio", valor: "50", estado: "CONHECIDO" as const, unidade: "MG" as const },
  ] }],
} as const

function requisicao(path: string) {
  return new Request(new URL(path, new URL(env().APP_URL).origin))
}

async function criarProdutoCompleto() {
  const { tenant, user } = await criarTenantDeTeste("Rotulagem")
  await prisma.tenant.update({ where: { id: tenant.id }, data: { documento: "12.345.678/0001-90" } })
  const fonte = await prisma.fonteNutricional.create({ data: { ...loteCompleto.fonte, termosVerificadosEm: new Date(loteCompleto.fonte.termosVerificadosEm) } })
  const nutrientes: Array<{ id: string }> = []
  for (const [ordem, item] of loteCompleto.alimentos[0].nutrientes.entries()) {
    nutrientes.push(await prisma.nutriente.upsert({ where: { chave: item.chave }, update: { unidade: item.unidade, obrigatorioRotulo: true, ordem: ordem + 1, nome: item.chave }, create: { chave: item.chave, unidade: item.unidade, obrigatorioRotulo: true, ordem: ordem + 1, nome: item.chave } }))
  }
  const referencia = await prisma.alimentoReferencia.create({ data: { fonte: loteCompleto.fonte.codigo, fonteNutricionalId: fonte.id, codigoFonte: "ROT-001", nome: "Ingrediente completo", baseNutricional: "CRU", nutrientes: { create: loteCompleto.alimentos[0].nutrientes.map((item, indice) => ({ nutrienteId: nutrientes[indice].id, valor: item.valor, estado: item.estado, unidade: item.unidade })) } } })
  const insumo = await prisma.insumo.create({ data: { tenantId: tenant.id, nome: "Ingrediente completo", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1, alimentoReferenciaId: referencia.id } })
  const produto = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Produto rotulável", precoVendaCentavos: 1000, tipo: "MARMITA", validadeDias: 5, pesoLiquidoG: 100, porcoesPorEmbalagem: 1, porcaoQuantidade: 100, porcaoUnidade: "G", medidaCaseira: "1 embalagem" } })
  await prisma.produtoItem.create({ data: { tenantId: tenant.id, produtoId: produto.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
  await recalcularProdutoNutricional(tenant.id, produto.id)
  await revisarAlergenicosDoProduto(tenant.id, user.id, produto.id, { ingredientes: ["Ingrediente completo"], alergenicos: [{ chave: "TRIGO", estado: "NAO_CONTEM" }] })
  Object.assign(sessao, { tenantId: tenant.id, userId: user.id, papel: "DONO", modulos: ["NUTRICAO"] })
  return { tenant, user, produto, insumo }
}

describe("ficha técnica e etiqueta nutricional (RF-210/RF-211/RF-1002)", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("emite checklist pronto e PDFs sem custo quando todos os requisitos estão completos", async () => {
    const { produto } = await criarProdutoCompleto()
    const prontidao = await GET_ROTULAGEM(requisicao(`/api/v1/produtos/${produto.id}/rotulagem`), { params: Promise.resolve({ id: produto.id }) })
    expect(prontidao.status).toBe(200)
    expect(await prontidao.json()).toMatchObject({ pronta: true, bloqueios: [] })

    const ficha = await GET_FICHA(requisicao(`/api/v1/produtos/${produto.id}/ficha-pdf`), { params: Promise.resolve({ id: produto.id }) })
    const etiqueta = await GET_ETIQUETA(requisicao(`/api/v1/produtos/${produto.id}/etiqueta-pdf`), { params: Promise.resolve({ id: produto.id }) })
    expect(ficha.headers.get("content-type")).toContain("application/pdf")
    expect(etiqueta.headers.get("content-disposition")).toContain("etiqueta-")
    expect(new TextDecoder().decode(new Uint8Array(await etiqueta.arrayBuffer()))).toContain("%PDF")
  })

  it("imprime a validade do lote nos dois formatos apenas para quem acessa seu estoque", async () => {
    const { tenant, produto } = await criarProdutoCompleto()
    const lote = await prisma.loteEstoque.create({ data: {
      tenantId: tenant.id, produtoId: produto.id, tipoItem: "PRODUTO", quantidade: 1,
      codigo: "PROD-1", validade: new Date(Date.UTC(2026, 11, 12)), ordemProducaoId: "ordem-de-teste",
    } })
    const params = { params: Promise.resolve({ id: produto.id }) }
    const etiqueta = (formato: string) => GET_ETIQUETA(
      requisicao(`/api/v1/produtos/${produto.id}/etiqueta-pdf?loteId=${lote.id}&formato=${formato}`), params,
    )
    expect((await etiqueta("termica")).status).toBe(403)
    sessao.modulos.push("ESTOQUE")
    for (const formato of ["termica", "colorida"]) {
      const resposta = await etiqueta(formato)
      expect(resposta.status).toBe(200)
      expect(new TextDecoder().decode(await resposta.arrayBuffer())).toContain("12/12/2026")
    }
    sessao.papel = "ATENDENTE"
    expect((await etiqueta("termica")).status).toBe(403)
    const outro = await criarTenantDeTeste("Outra rotulagem")
    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id, papel: "DONO" })
    expect((await etiqueta("termica")).status).toBe(404)
  })

  it("emite ficha como prévia, mas bloqueia etiqueta incompleta", async () => {
    const { tenant, user } = await criarTenantDeTeste("Rotulagem incompleta")
    const produto = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Produto pendente", precoVendaCentavos: 1000 } })
    Object.assign(sessao, { tenantId: tenant.id, userId: user.id, papel: "DONO", modulos: ["NUTRICAO"] })

    const prontidao = await GET_ROTULAGEM(requisicao(`/api/v1/produtos/${produto.id}/rotulagem`), { params: Promise.resolve({ id: produto.id }) })
    expect(await prontidao.json()).toMatchObject({ pronta: false })
    const ficha = await GET_FICHA(requisicao(`/api/v1/produtos/${produto.id}/ficha-pdf`), { params: Promise.resolve({ id: produto.id }) })
    expect(new TextDecoder().decode(new Uint8Array(await ficha.arrayBuffer()))).toContain("%PDF")
    const etiqueta = await GET_ETIQUETA(requisicao(`/api/v1/produtos/${produto.id}/etiqueta-pdf`), { params: Promise.resolve({ id: produto.id }) })
    expect(etiqueta.status).toBe(422)
    expect(await etiqueta.json()).toMatchObject({ code: "ETIQUETA_NAO_PRONTA" })
  })

  it("etiqueta do lote da produção mostra fabricação, validade e código iguais ao lote (#195)", async () => {
    const { tenant, user, produto, insumo } = await criarProdutoCompleto()
    sessao.modulos = ["NUTRICAO", "ESTOQUE"]
    const db = prismaDoTenant(tenant.id)
    await db.estoqueProduto.create({ data: { tenantId: tenant.id, produtoId: produto.id } })
    await registrarMovimentacaoManual(tenant.id, user.id, {
      insumoId: insumo.id, tipo: "ENTRADA", quantidade: "1000", motivo: "Estoque inicial",
    })
    const ordem = await db.ordemProducao.create({
      data: {
        tenantId: tenant.id,
        data: paraDataDoBanco("2026-12-15"),
        itens: {
          create: [{
            tenantId: tenant.id, produtoId: produto.id, qtdePlanejada: 2,
            consumoUnitario: [{ insumoId: insumo.id, quantidade: "100", unidade: "G" }],
          }],
        },
      },
      select: { id: true, itens: { select: { id: true } } },
    })

    const atualizada = await atualizarOrdem(tenant.id, user.id, ordem.id, esquemaAtualizarOrdem.parse({
      concluir: true,
      itens: [{ id: ordem.itens[0]!.id, quantidade: 2, validade: "2026-12-20", codigoLote: "OP-20261215-1" }],
    }))
    expect(atualizada.lotes).toMatchObject([
      { produtoId: produto.id, codigo: "OP-20261215-1", validade: "2026-12-20", quantidade: 2 },
    ])
    const lote = await db.loteEstoque.findUniqueOrThrow({ where: { id: atualizada.lotes![0]!.id } })
    expect(lote.ordemProducaoId).toBe(ordem.id)

    const resposta = await GET_ETIQUETA(
      requisicao(`/api/v1/produtos/${produto.id}/etiqueta-pdf?loteId=${lote.id}&formato=termica&quantidade=2`),
      { params: Promise.resolve({ id: produto.id }) },
    )
    expect(resposta.status).toBe(200)
    expect(resposta.headers.get("content-type")).toContain("application/pdf")
    const textoDoPdf = new TextDecoder().decode(await resposta.arrayBuffer())
    expect(textoDoPdf).toContain("15/12/2026")
    expect(textoDoPdf).toContain("20/12/2026")
    expect(textoDoPdf).toContain("OP-20261215-1")
  })

  it("isola tenant e respeita módulo e leitura da Cozinha", async () => {
    const { produto } = await criarProdutoCompleto()
    const outro = await criarTenantDeTeste("Outro negócio")
    sessao.tenantId = outro.tenant.id
    const isolado = await GET_ROTULAGEM(requisicao(`/api/v1/produtos/${produto.id}/rotulagem`), { params: Promise.resolve({ id: produto.id }) })
    expect(isolado.status).toBe(404)

    sessao.tenantId = (await prisma.produto.findUniqueOrThrow({ where: { id: produto.id }, select: { tenantId: true } })).tenantId
    sessao.papel = "COZINHA"
    expect((await GET_FICHA(requisicao(`/api/v1/produtos/${produto.id}/ficha-pdf`), { params: Promise.resolve({ id: produto.id }) })).status).toBe(200)
    sessao.modulos = []
    expect((await GET_ROTULAGEM(requisicao(`/api/v1/produtos/${produto.id}/rotulagem`), { params: Promise.resolve({ id: produto.id }) })).status).toBe(403)
  })
})
