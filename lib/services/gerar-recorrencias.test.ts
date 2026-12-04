import { beforeEach, expect, it, vi } from "vitest"
import { gerarRecorrencia } from "./gerar-recorrencias"
import { conflito } from "@/lib/http/erros"

const { banco, criarPedido, exigirPlano } = vi.hoisted(() => ({
  banco: {
    assinaturaCliente: { findFirst: vi.fn(), update: vi.fn() },
    tenant: { findUniqueOrThrow: vi.fn() },
    auditLog: { create: vi.fn(), findFirst: vi.fn() },
    pedido: { findFirst: vi.fn() },
    assinaturaClienteItem: { findMany: vi.fn() },
    produto: { findMany: vi.fn() },
    pedidoItem: { aggregate: vi.fn() },
    $queryRaw: vi.fn(),
  },
  criarPedido: vi.fn(),
  exigirPlano: vi.fn(),
}))
vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant: () => ({ $transaction: (fn: (tx: typeof banco) => unknown) => fn(banco) }) }))
vi.mock("@/lib/services/pedidos", () => ({ criarPedidoNaTransacao: criarPedido, travarCapacidade: vi.fn() }))
vi.mock("@/lib/services/uso-do-plano", () => ({ exigirCriacaoNoPlano: exigirPlano, travarCriacaoNoPlano: vi.fn() }))
vi.mock("@/lib/services/recorrencias", () => ({
  moduloRecorrencia: vi.fn(async () => true), travarRecorrencia: vi.fn(), calcularProxima: vi.fn(() => new Date("2026-12-12T00:00:00Z")),
}))

const agora = new Date("2026-12-04T07:00:00Z")
beforeEach(() => {
  vi.resetAllMocks()
  banco.assinaturaCliente.findFirst.mockResolvedValue({
    ativa: true, clienteId: "cliente", tipoEntrega: "RETIRADA", proximaGeracaoEm: new Date("2026-12-05T00:00:00Z"),
  })
  banco.tenant.findUniqueOrThrow.mockResolvedValue({ timezone: "America/Sao_Paulo", horarioCorte: null, antecedenciaMinimaHoras: 12 })
  banco.$queryRaw.mockResolvedValue([{ id: "cliente" }])
  banco.assinaturaClienteItem.findMany.mockResolvedValue([{ produtoId: "ativo", quantidade: 2 }, { produtoId: "lotado", quantidade: 1 }])
  banco.produto.findMany.mockResolvedValue([
    { id: "ativo", nome: "Marmita", ativo: true, capacidadeDiaria: null },
    { id: "lotado", nome: "Sopa", ativo: true, capacidadeDiaria: 2 },
  ])
  banco.pedidoItem.aggregate.mockResolvedValue({ _sum: { quantidade: 2 } })
  criarPedido.mockResolvedValue({ id: "pedido" })
})

it("cria pedido pendente e registra os itens sem capacidade", async () => {
  expect(await gerarRecorrencia("tenant", "regra", agora)).toBe(true)
  expect(criarPedido).toHaveBeenCalledWith(banco, "tenant", expect.anything(), expect.objectContaining({
    itens: [{ produtoId: "ativo", quantidade: 2 }], confirmarAoCriar: false,
  }), expect.anything(), { assinaturaId: "regra", canal: "ASSINATURA", chaveIdempotencia: "recorrencia:regra:2026-12-05" })
  expect(banco.auditLog.create).toHaveBeenCalledWith({ data: expect.objectContaining({ acao: "GERADO", depois: { data: "2026-12-05", pedidoId: "pedido", omitidos: ["Sopa"] } }) })
})

it("não gera pedidos em ocorrências já puladas", async () => {
  banco.auditLog.findFirst.mockResolvedValue({ acao: "PULAR" })
  expect(await gerarRecorrencia("tenant", "regra", agora)).toBe(false)
  expect(criarPedido).not.toHaveBeenCalled()
})

it("preserva a próxima data quando o plano bloqueia a criação", async () => {
  exigirPlano.mockRejectedValue(conflito("LIMITE_DE_PEDIDOS", "Limite atingido"))
  expect(await gerarRecorrencia("tenant", "regra", agora)).toBe(false)
  expect(banco.assinaturaCliente.update).not.toHaveBeenCalled()
  expect(banco.auditLog.create).toHaveBeenCalledWith({ data: expect.objectContaining({ acao: "BLOQUEADO" }) })
})

it("registra a ocorrência sem criar pedido se nenhum item estiver disponível", async () => {
  banco.produto.findMany.mockResolvedValue([
    { id: "ativo", nome: "Marmita", ativo: false, capacidadeDiaria: null },
    { id: "lotado", nome: "Sopa", ativo: true, capacidadeDiaria: 2 },
  ])
  expect(await gerarRecorrencia("tenant", "regra", agora)).toBe(false)
  expect(criarPedido).not.toHaveBeenCalled()
  expect(banco.auditLog.create).toHaveBeenCalledWith({ data: expect.objectContaining({
    acao: "NAO_GERADO", depois: { data: "2026-12-05", pedidoId: null, omitidos: ["Marmita", "Sopa"] },
  }) })
})
