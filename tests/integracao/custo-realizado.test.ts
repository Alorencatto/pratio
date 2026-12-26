import { randomUUID } from "node:crypto"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as listar } from "@/app/api/v1/produtos/route"
import { esquemaRecebimento } from "@/lib/schemas/compra"
import { esquemaAtualizarOrdem } from "@/lib/schemas/producao"
import { prisma } from "@/lib/prisma"
import { receberCompra, registrarCompra } from "@/lib/services/compras-registradas"
import { calcularCmv } from "@/lib/services/cmv"
import { atualizarOrdem, gerarOrdemDoDia } from "@/lib/services/ordens-producao"
import { listarProdutos } from "@/lib/services/produtos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

const sessao = vi.hoisted(() => ({
  tenantId: "", userId: "", papel: "DONO", modulos: ["FINANCEIRO", "ESTOQUE"] as string[],
}))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

async function comprar(
  tenantId: string,
  userId: string,
  insumoId: string,
  quantidade: string,
  preco: number,
  unidadeBase: "G" | "UN",
) {
  const id = randomUUID()
  await registrarCompra(tenantId, userId, {
    id, data: diaDaquiA(0), fornecedorId: null, observacoes: "",
    itens: [{ insumoId, unidadeBase, quantidade, precoTotalCentavos: preco, atualizaCusto: false }],
  })
  await receberCompra(tenantId, userId, id, esquemaRecebimento.parse({
    itens: [{
      insumoId, quantidadeRecebida: quantidade, precoRecebidoCentavos: preco, motivoDivergencia: "",
    }],
  }))
}

describe("#205 custo e margem realizados", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("duas compras do mesmo insumo, soma das ordens fecha com o CMV e Cozinha não vê custo", async () => {
    const c = await montarCenarioDeProducao("Custo realizado")
    await prisma.tenantModulo.createMany({
      data: [
        { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true },
        { tenantId: c.tenant.id, modulo: "FINANCEIRO", ativo: true },
      ],
    })
    Object.assign(sessao, {
      tenantId: c.tenant.id, userId: c.user.id, papel: "DONO", modulos: ["FINANCEIRO", "ESTOQUE"],
    })

    await comprar(c.tenant.id, c.user.id, c.farinhaId, "2000", 400, "G")
    await comprar(c.tenant.id, c.user.id, c.farinhaId, "2000", 1200, "G")
    await comprar(c.tenant.id, c.user.id, c.caixaId, "20", 2000, "UN")

    const hoje = diaDaquiA(0)
    const entrega = diaDaquiA(1)
    await c.pedido(1, 4, "CONFIRMADO")
    const ordem = await gerarOrdemDoDia(c.tenant.id, entrega, false)
    await atualizarOrdem(c.tenant.id, c.user.id, ordem.id, esquemaAtualizarOrdem.parse({
      concluir: true,
      itens: ordem.itens.map((item) => ({ id: item.id, quantidade: item.qtdePlanejada })),
    }))

    const cmv = await calcularCmv(c.tenant.id, { de: hoje, ate: entrega })
    expect(cmv.real).not.toBeNull()
    expect(cmv.realizado).not.toBeNull()
    expect(cmv.realizado!.ordens.length).toBeGreaterThan(0)
    expect(Math.abs(
      cmv.realizado!.somaOrdensCentavos + cmv.realizado!.naoAtribuidoCentavos - cmv.real!.centavos,
    )).toBeLessThanOrEqual(1)
    expect(cmv.realizado!.ordens[0]!.usouCustoCadastrado).toBe(false)
    expect(cmv.realizado!.produtos[0]!.margemRealizadaPercent).not.toBeNull()

    const soBarata = 400 / 2000
    const movimentos = await prismaDoTenant(c.tenant.id).movimentacaoEstoque.findMany({
      where: { tipo: "PRODUCAO", insumoId: c.farinhaId },
      select: { quantidade: true, lote: { select: { compraItem: { select: { precoRecebidoCentavos: true, quantidadeRecebida: true } } } } },
    })
    expect(movimentos.length).toBeGreaterThan(0)
    const custoLote = movimentos[0]!.lote?.compraItem
    expect(custoLote?.precoRecebidoCentavos).toBe(400)
    expect(Number(custoLote?.quantidadeRecebida?.toString())).toBe(2000)
    expect(soBarata).toBe(0.2)

    const listaDono = await listarProdutos(c.tenant.id, { ativo: "true", limite: 15 }, true)
    expect(listaDono.itens[0]?.margemPlanejadaPercent).not.toBeNull()
    expect(listaDono.itens[0]?.margemRealizadaPercent).not.toBeNull()

    sessao.papel = "COZINHA"
    const listaCozinha = await listarProdutos(c.tenant.id, { ativo: "true", limite: 15 }, false)
    expect(listaCozinha.itens[0]).toMatchObject({
      custoTotalCentavos: null,
      margemPlanejadaPercent: null,
      margemRealizadaPercent: null,
      usouCustoCadastrado: null,
      causasDesvio: null,
    })
    const api = await listar(new Request("http://localhost/api/v1/produtos?limite=15"), { params: Promise.resolve({}) })
    const corpo = await api.json() as { itens: Record<string, unknown>[] }
    expect(corpo.itens[0]?.custoTotalCentavos).toBeNull()
    expect(corpo.itens[0]?.margemRealizadaPercent).toBeNull()
    expect(JSON.stringify(corpo)).not.toMatch(/custoRealizado|Custo realizado/)
  })

  it("sem compra usa o custo cadastrado e sinaliza", async () => {
    const c = await montarCenarioDeProducao("Custo cadastrado")
    await prisma.tenantModulo.create({ data: { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true } })
    const { registrarMovimentacaoManual } = await import("@/lib/services/estoque-insumos")
    await registrarMovimentacaoManual(c.tenant.id, c.user.id, {
      insumoId: c.farinhaId, quantidade: "5000", tipo: "ENTRADA", motivo: "Contagem",
    })
    await registrarMovimentacaoManual(c.tenant.id, c.user.id, {
      insumoId: c.caixaId, quantidade: "20", tipo: "ENTRADA", motivo: "Contagem",
    })
    const hoje = diaDaquiA(0)
    const entrega = diaDaquiA(1)
    await c.pedido(1, 2, "CONFIRMADO")
    const ordem = await gerarOrdemDoDia(c.tenant.id, entrega, false)
    await atualizarOrdem(c.tenant.id, c.user.id, ordem.id, esquemaAtualizarOrdem.parse({
      concluir: true,
      itens: ordem.itens.map((item) => ({ id: item.id, quantidade: item.qtdePlanejada })),
    }))
    const cmv = await calcularCmv(c.tenant.id, { de: hoje, ate: entrega })
    expect(cmv.realizado?.ordens[0]?.usouCustoCadastrado).toBe(true)
    expect(cmv.realizado?.produtos[0]?.usouCustoCadastrado).toBe(true)
  })
})
