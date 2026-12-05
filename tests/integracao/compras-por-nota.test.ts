import { randomUUID } from "node:crypto"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { POST } from "@/app/api/v1/compras/por-nota/route"
import { POST as receber } from "@/app/api/v1/compras/[id]/recebimento/route"
import { GET } from "@/app/api/v1/estoque/insumos/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["ESTOQUE"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))
const params = { params: Promise.resolve({}) }

function req(dados: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL("/api/v1/compras/por-nota", origem), {
    method: "POST",
    headers: { Origin: origem },
    body: JSON.stringify(dados),
  })
}

describe("RF-806 compra por nota", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("lança a nota e atualiza saldo e custo apenas na conferência", async () => {
    const base = await montarCenarioDeProducao("Nota")
    Object.assign(sessao, { tenantId: base.tenant.id, userId: base.user.id, papel: "DONO", modulos: ["ESTOQUE"] })
    const db = prismaDoTenant(base.tenant.id)
    const id = randomUUID()

    const resposta = await POST(req({
      id,
      data: "2026-12-04",
      fornecedorId: null,
      observacoes: "Importado da nota: Mercado Teste",
      itens: [
        {
          modo: "existente",
          insumoId: base.farinhaId,
          unidadeBase: "G",
          quantidade: "500.000",
          precoTotalCentavos: 400,
          validade: "2026-12-08",
          codigoLote: "NOTA-1",
          atualizaCusto: false,
        },
        {
          modo: "novo",
          nome: "Sal grosso da nota",
          unidadeEntrada: "KG",
          embalagemQuantidade: 1,
          embalagemPrecoCentavos: 350,
          quantidade: "1000.000",
          precoTotalCentavos: 350,
          atualizaCusto: true,
        },
      ],
    }), params)

    expect(resposta.status, await resposta.text()).toBe(201)
    expect(await db.movimentacaoEstoque.count({ where: { compraId: id } })).toBe(0)
    const novo = await db.insumo.findFirstOrThrow({ where: { nome: "Sal grosso da nota" } })
    expect(novo).toMatchObject({ unidadeBase: "G", ativo: true, embalagemPrecoCentavos: 0 })
    expect(await db.insumoPrecoHistorico.count({ where: { insumoId: novo.id } })).toBe(0)
    const confirmacao = await receber(req({ itens: [
      { insumoId: base.farinhaId, quantidadeRecebida: "500", precoRecebidoCentavos: 400, validade: "2026-12-08", codigoLote: "NOTA-1", motivoDivergencia: "" },
      { insumoId: novo.id, quantidadeRecebida: "1000", precoRecebidoCentavos: 400, motivoDivergencia: "Valor da entrega" },
    ] }), { params: Promise.resolve({ id }) })
    expect(confirmacao.status).toBe(200)
    expect((await db.estoqueInsumo.findFirstOrThrow({ where: { insumoId: base.farinhaId } })).qtdeAtual.toString()).toBe("500")
    expect(await db.loteEstoque.findFirstOrThrow({ where: { insumoId: base.farinhaId } })).toMatchObject({ codigo: "NOTA-1", compraItemId: expect.any(String) })
    expect((await db.insumo.findFirstOrThrow({ where: { id: novo.id } })).embalagemPrecoCentavos).toBe(400)
    expect((await db.estoqueInsumo.findFirstOrThrow({ where: { insumoId: novo.id } })).qtdeAtual.toString()).toBe("1000")

    const outro = await montarCenarioDeProducao("Outro")
    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id })
    const lista = await (await GET(new Request(new URL("/api/v1/estoque/insumos?busca=Sal", new URL(env().APP_URL).origin), {
      headers: { Origin: new URL(env().APP_URL).origin },
    }), params)).json()
    expect(lista.itens).toEqual([])
  })

  it("não cria segundo insumo ao vincular um existente", async () => {
    const base = await montarCenarioDeProducao("Vinculo")
    Object.assign(sessao, { tenantId: base.tenant.id, userId: base.user.id, papel: "DONO", modulos: ["ESTOQUE"] })
    const db = prismaDoTenant(base.tenant.id)
    const antes = await db.insumo.count()

    const resposta = await POST(req({
      id: randomUUID(),
      data: "2026-12-04",
      fornecedorId: null,
      observacoes: "",
      itens: [{
        modo: "existente",
        insumoId: base.farinhaId,
        unidadeBase: "G",
        quantidade: "100.000",
        precoTotalCentavos: 90,
        atualizaCusto: false,
      }],
    }), params)

    expect(resposta.status).toBe(201)
    expect(await db.insumo.count()).toBe(antes)
  })
})
