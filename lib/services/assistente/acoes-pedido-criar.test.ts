import { describe, expect, it, vi } from "vitest"

const conferirAgenda = vi.hoisted(() => vi.fn())
const criarPedido = vi.hoisted(() => vi.fn())
const prismaDoTenant = vi.hoisted(() => vi.fn())

vi.mock("@/lib/services/agenda", () => ({ conferirAgendaDoPedido: conferirAgenda }))
vi.mock("@/lib/services/pedidos", () => ({ criarPedido }))
vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant }))

import type { ContextoAssistente } from "@/lib/auth/assistente"
import type { ISODateString } from "@/lib/domain/datas"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import {
  chaveIdempotenciaCriacaoPedido,
  concluirCriacaoPedidoStandalone,
  prepararCriacaoPedido,
} from "./acoes-pedido-criar"

describe("prévia de pedido", () => {
  it("consulta a agenda na mesma transação do tenant", async () => {
    const tx = {
      cliente: { findFirst: vi.fn().mockResolvedValue({ id: "cliente", nome: "Cliente" }) },
      produto: { findMany: vi.fn().mockResolvedValue([{ id: "produto", nome: "Produto", precoVendaCentavos: 1000 }]) },
      acaoAssistente: { create: vi.fn().mockResolvedValue({ id: "acao", expiraEm: new Date(), status: "PENDENTE" }) },
    } as unknown as TransacaoDoTenant
    conferirAgenda.mockResolvedValue([])
    const ctx = { tenantId: "tenant", userId: "usuario", vinculoId: "vinculo", chatId: "chat" } as ContextoAssistente
    const entrada = { tipo: "PEDIDO_CRIAR" as const, parametros: {
      clienteId: "cliente", itens: [{ produtoId: "produto", quantidade: 1 }], tipoEntrega: "RETIRADA" as const,
      dataEntrega: "2099-01-15" as ISODateString, taxaEntregaCentavos: 0, confirmarAoCriar: false,
    } }
    await prepararCriacaoPedido(tx, ctx, entrada, "chave", new Date())
    expect(conferirAgenda).toHaveBeenCalledWith("tenant", expect.anything(), expect.any(Date), tx)
  })
})

describe("confirmação idempotente de pedido (RF-1307)", () => {
  const ctx = {
    tenantId: "tenant",
    userId: "usuario",
    nomeUsuario: "Ana",
    canal: "MCP",
    vinculoId: "token",
    chatId: "mcp:token",
  } as ContextoAssistente
  const previa = {
    dados: {
      clienteId: "cliente",
      itens: [{ produtoId: "produto", quantidade: 1 }],
      tipoEntrega: "RETIRADA",
      dataEntrega: "2099-01-15",
      taxaEntregaCentavos: 0,
      aceitarAvisos: true,
    },
  }

  it("reusa pedido existente em choque de chave e marca a ação", async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 1 })
    const findFirstAcao = vi.fn().mockResolvedValue({
      id: "acao-1",
      status: "PENDENTE",
      resultado: null,
      previa,
    })
    const findFirstPedido = vi.fn().mockResolvedValue({ id: "pedido-1", numero: 42 })
    prismaDoTenant.mockReturnValue({
      acaoAssistente: { findFirst: findFirstAcao, updateMany },
      pedido: { findFirst: findFirstPedido },
    })
    criarPedido.mockRejectedValue({ code: "P2002" })

    const resultado = await concluirCriacaoPedidoStandalone(
      ctx,
      { userId: "usuario", papel: "DONO" },
      { id: "acao-1", previa },
      new Date("2026-12-18T22:00:00.000Z"),
    )

    expect(criarPedido).toHaveBeenCalledWith(
      "tenant",
      { userId: "usuario", papel: "DONO" },
      previa.dados,
      expect.objectContaining({ chaveIdempotencia: chaveIdempotenciaCriacaoPedido("acao-1") }),
    )
    expect(findFirstPedido).toHaveBeenCalledWith({
      where: { chaveIdempotencia: chaveIdempotenciaCriacaoPedido("acao-1") },
      select: { id: true, numero: true },
    })
    expect(resultado).toMatchObject({ status: "EXECUTADA", pedidoId: "pedido-1", numero: 42 })
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: "acao-1", status: "PENDENTE" },
      data: expect.objectContaining({ status: "EXECUTADA", resultado }),
    })
  })

  it("devolve o resultado já persistido quando a ação já está EXECUTADA", async () => {
    const pronto = { status: "EXECUTADA", pedidoId: "p", numero: 7, texto: "ok" }
    prismaDoTenant.mockReturnValue({
      acaoAssistente: {
        findFirst: vi.fn().mockResolvedValue({ id: "acao-1", status: "EXECUTADA", resultado: pronto, previa }),
        updateMany: vi.fn(),
      },
      pedido: { findFirst: vi.fn() },
    })
    criarPedido.mockReset()
    const resultado = await concluirCriacaoPedidoStandalone(
      ctx,
      { userId: "usuario", papel: "DONO" },
      { id: "acao-1", previa },
      new Date(),
    )
    expect(resultado).toEqual(pronto)
    expect(criarPedido).not.toHaveBeenCalled()
  })
})
