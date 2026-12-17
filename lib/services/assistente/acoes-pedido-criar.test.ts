import { describe, expect, it, vi } from "vitest"

const conferirAgenda = vi.hoisted(() => vi.fn())
vi.mock("@/lib/services/agenda", () => ({ conferirAgendaDoPedido: conferirAgenda }))
vi.mock("@/lib/services/pedidos", () => ({ criarPedido: vi.fn() }))
vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant: vi.fn() }))

import type { ContextoAssistente } from "@/lib/auth/assistente"
import type { ISODateString } from "@/lib/domain/datas"
import type { TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"
import { prepararCriacaoPedido } from "./acoes-pedido-criar"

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
