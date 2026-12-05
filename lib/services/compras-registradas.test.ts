import Decimal from "decimal.js"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { cancelarCompra, receberCompra, registrarCompra } from "./compras-registradas"
import { movimentarLotes } from "./lotes-estoque"
import { recalcularCascata } from "./cascata"
import { esquemaCompra, esquemaRecebimento } from "@/lib/schemas/compra"

vi.mock("@/lib/tenant/prisma-tenant", () => ({
  prismaDoTenant: () => ({
    $transaction: async (operacao: (transacao: typeof tx) => Promise<unknown>) => operacao(tx),
  }),
}))
vi.mock("./cascata", () => ({ recalcularCascata: vi.fn() }))
vi.mock("./lotes-estoque", () => ({ movimentarLotes: vi.fn() }))

const dados = esquemaCompra.parse({
  id: "0a0663f7-7bd0-4ac4-938a-e9f4ee22f22e", data: "2026-12-04", fornecedorId: null, observacoes: "",
  itens: [{ insumoId: "farinha", unidadeBase: "G", quantidade: "1000", precoTotalCentavos: 500, atualizaCusto: true }],
})
const insumo = {
  id: "farinha", nome: "Farinha", unidadeBase: "G", embalagemQtde: new Decimal(1000),
  custoPorUnidadeBaseCentavos: new Decimal("0.5"), exigeValidade: true,
}
const lancada = {
  id: dados.id, status: "LANCADA", data: new Date(Date.UTC(2026, 11, 4)), totalCentavos: 500,
  itens: [{ ...dados.itens[0], id: "linha", quantidade: new Decimal(1000), insumo }],
}
const recebido = esquemaRecebimento.parse({ itens: [{
  insumoId: "farinha", quantidadeRecebida: "500", precoRecebidoCentavos: 400, motivoDivergencia: "Entrega menor",
  validade: "2026-12-20", codigoLote: "F01",
}] })
const tx = {
  compra: { findFirst: vi.fn(), findFirstOrThrow: vi.fn(), create: vi.fn(), update: vi.fn() },
  compraItem: { create: vi.fn(), updateMany: vi.fn() },
  estoqueInsumo: { findUnique: vi.fn(), upsert: vi.fn() },
  insumo: { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  insumoPrecoHistorico: { create: vi.fn() },
  auditLog: { create: vi.fn() },
}

describe("RF-808 serviço de compras", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it("lança a compra sem escrita no saldo, lote ou custo", async () => {
    tx.insumo.findMany.mockResolvedValue([insumo])
    tx.compra.findFirstOrThrow.mockResolvedValue(lancada)
    const resultado = await registrarCompra("tenant", "operador", dados)
    expect(resultado.compra.status).toBe("LANCADA")
    expect(tx.compra.create).toHaveBeenCalledOnce()
    expect(tx.compraItem.create).toHaveBeenCalledOnce()
    expect(tx.estoqueInsumo.upsert).not.toHaveBeenCalled()
    expect(movimentarLotes).not.toHaveBeenCalled()
    expect(tx.insumoPrecoHistorico.create).not.toHaveBeenCalled()
  })

  it("grava o lote e atualiza histórico, cascata e alerta pelo recebido", async () => {
    tx.insumo.findFirst.mockResolvedValue(insumo)
    tx.compra.findFirst.mockResolvedValueOnce(lancada).mockResolvedValue({
      ...lancada, status: "DIVERGENTE", totalRecebidoCentavos: 400,
    })
    vi.mocked(recalcularCascata).mockResolvedValue([])
    const resultado = await receberCompra("tenant", "operador", dados.id, recebido)
    expect(resultado.alertas).toEqual([{ nome: "Farinha", percentual: 60 }])
    expect(resultado.compra).toMatchObject({ status: "DIVERGENTE", totalRecebidoCentavos: 400 })
    expect(movimentarLotes).toHaveBeenCalledWith(tx, expect.objectContaining({
      tenantId: "tenant", userId: "operador", compraId: dados.id,
    }), "0", "500.000", expect.objectContaining({ compraItemId: "linha", validade: "2026-12-20", codigoLote: "F01" }))
    expect(tx.insumoPrecoHistorico.create).toHaveBeenCalledWith({ data: expect.objectContaining({
      embalagemPrecoCentavos: 800, custoPorUnidadeBaseCentavos: "0.800000", origem: "COMPRA",
    }) })
    expect(recalcularCascata).toHaveBeenCalledWith(tx, "tenant", ["farinha"])
  })

  it("retorna o registro encerrado no reenvio, sem reaplicar o estoque", async () => {
    tx.compra.findFirst.mockResolvedValue({
      ...lancada, status: "DIVERGENTE", itens: [{
        ...lancada.itens[0], quantidadeRecebida: new Decimal(500), precoRecebidoCentavos: 400,
        motivoDivergencia: "Entrega menor", validadeRecebida: new Date(Date.UTC(2026, 11, 20)), codigoLoteRecebido: "F01",
      }],
    })
    expect((await receberCompra("tenant", "operador", dados.id, recebido)).repetida).toBe(true)
    expect(tx.compraItem.updateMany).not.toHaveBeenCalled()
    expect(movimentarLotes).not.toHaveBeenCalled()
  })

  it("cancela uma compra pendente e bloqueia seu recebimento", async () => {
    tx.compra.findFirst.mockResolvedValueOnce(lancada).mockResolvedValue({ ...lancada, status: "CANCELADA" })
    expect((await cancelarCompra("tenant", "operador", dados.id)).status).toBe("CANCELADA")
    await expect(receberCompra("tenant", "operador", dados.id, recebido)).rejects.toMatchObject({ status: 409 })
    expect(movimentarLotes).not.toHaveBeenCalled()
    expect(tx.insumoPrecoHistorico.create).not.toHaveBeenCalled()
  })
})
