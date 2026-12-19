import { beforeEach, describe, expect, it, vi } from "vitest"

const { pedidoFindMany, clienteFindMany, produtoFindMany, prismaDoTenant } = vi.hoisted(() => {
  const pedidoFindMany = vi.fn()
  const clienteFindMany = vi.fn()
  const produtoFindMany = vi.fn()
  return {
    pedidoFindMany,
    clienteFindMany,
    produtoFindMany,
    prismaDoTenant: vi.fn(() => ({
      pedido: { findMany: pedidoFindMany },
      cliente: { findMany: clienteFindMany },
      produto: { findMany: produtoFindMany },
    })),
  }
})

vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant }))

import { buscarNoPainel } from "./busca-global"

describe("buscarNoPainel (RF-512)", () => {
  beforeEach(() => {
    pedidoFindMany.mockReset()
    clienteFindMany.mockReset()
    produtoFindMany.mockReset()
    prismaDoTenant.mockClear()
    pedidoFindMany.mockResolvedValue([])
    clienteFindMany.mockResolvedValue([])
    produtoFindMany.mockResolvedValue([])
  })

  it("consulta só o tenant informado e limita cada grupo", async () => {
    await buscarNoPainel("tenant-da-sessao", "DONO", "maria")
    expect(prismaDoTenant).toHaveBeenCalledWith("tenant-da-sessao")
    expect(pedidoFindMany).toHaveBeenCalledWith(expect.objectContaining({ take: 5 }))
    expect(clienteFindMany).toHaveBeenCalledWith(expect.objectContaining({ take: 5 }))
    expect(produtoFindMany).toHaveBeenCalledWith(expect.objectContaining({ take: 5 }))
  })

  it("não busca cadastro de clientes nem telefone para a Cozinha", async () => {
    pedidoFindMany.mockResolvedValue([
      { id: "p1", numero: 4, cliente: { nome: "Mariana" } },
    ])
    const resultado = await buscarNoPainel("tenant-a", "COZINHA", "mari")
    expect(clienteFindMany).not.toHaveBeenCalled()
    expect(pedidoFindMany).toHaveBeenCalledWith(expect.objectContaining({
      select: { id: true, numero: true, cliente: { select: { nome: true, telefone: false } } },
    }))
    expect(resultado.clientes).toEqual([])
    expect(resultado.pedidos[0]).toEqual({
      id: "p1",
      numero: 4,
      clienteNome: "Mariana",
      clienteTelefone: null,
    })
    expect(JSON.stringify(resultado)).not.toMatch(/Centavos|telefone":"\+/)
  })

  it("restringe o Entregador a entregas elegíveis e omite clientes", async () => {
    await buscarNoPainel("tenant-a", "ENTREGADOR", "10")
    expect(clienteFindMany).not.toHaveBeenCalled()
    expect(pedidoFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        tipoEntrega: "ENTREGA",
        status: { in: ["PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"] },
      }),
    }))
  })

  it("não consulta o banco quando o termo está vazio", async () => {
    await expect(buscarNoPainel("tenant-a", "DONO", "   ")).resolves.toEqual({
      pedidos: [],
      clientes: [],
      produtos: [],
    })
    expect(prismaDoTenant).not.toHaveBeenCalled()
  })
})
