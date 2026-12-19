import { beforeEach, expect, it, vi } from "vitest"
import { gerarRecorrencia } from "./gerar-recorrencias"
import { conflito } from "@/lib/http/erros"

const { banco, criarPedido, exigirPlano } = vi.hoisted(() => ({
  banco: {
    assinaturaCliente: { findFirst: vi.fn(), update: vi.fn() },
    tenant: { findUniqueOrThrow: vi.fn() },
    auditLog: { create: vi.fn(), findFirst: vi.fn() },
    pedido: { findFirst: vi.fn(), count: vi.fn() },
    bloqueioAgenda: { findMany: vi.fn() },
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
  banco.tenant.findUniqueOrThrow.mockResolvedValue({ timezone: "America/Sao_Paulo", horarioCorte: null, antecedenciaMinimaHoras: 12, diasFuncionamento: [0, 1, 2, 3, 4, 5, 6], capacidadePedidosDia: null, capacidadeUnidadesDia: null })
  banco.$queryRaw.mockResolvedValue([{ id: "cliente" }])
  banco.assinaturaClienteItem.findMany.mockResolvedValue([{ produtoId: "ativo", quantidade: 2 }, { produtoId: "lotado", quantidade: 1 }])
  banco.produto.findMany.mockResolvedValue([
    { id: "ativo", nome: "Marmita", ativo: true, capacidadeDiaria: null },
    { id: "lotado", nome: "Sopa", ativo: true, capacidadeDiaria: 2 },
  ])
  banco.pedidoItem.aggregate.mockResolvedValue({ _sum: { quantidade: 2 } })
  banco.pedido.count.mockResolvedValue(0)
  banco.bloqueioAgenda.findMany.mockResolvedValue([])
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

it("não gera pedido em dia bloqueado e registra o motivo", async () => {
  banco.bloqueioAgenda.findMany.mockResolvedValue([{ inicio: new Date("2026-12-05T00:00:00Z"), fim: new Date("2026-12-05T00:00:00Z"), motivo: "Férias" }])
  expect(await gerarRecorrencia("tenant", "regra", agora)).toBe(false)
  expect(criarPedido).not.toHaveBeenCalled()
  expect(banco.auditLog.create).toHaveBeenCalledWith({ data: expect.objectContaining({
    acao: "NAO_GERADO", depois: expect.objectContaining({ data: "2026-12-05", motivo: "Dia bloqueado: Férias." }),
  }) })
})

it("pula a ocorrência quando o prazo já passou", async () => {
  banco.assinaturaCliente.findFirst.mockResolvedValue({
    ativa: true, clienteId: "cliente", tipoEntrega: "RETIRADA", proximaGeracaoEm: new Date("2026-12-05T00:00:00Z"),
    inicioEm: new Date("2026-12-01T00:00:00Z"), frequencia: "SEMANAL", diasSemana: [6], fimEm: null,
  })
  banco.assinaturaCliente.update.mockResolvedValue({ proximaGeracaoEm: new Date("2026-12-12T00:00:00Z") })
  expect(await gerarRecorrencia("tenant", "regra", new Date("2026-12-05T16:00:00Z"))).toBe(false)
  expect(criarPedido).not.toHaveBeenCalled()
  expect(banco.auditLog.create).toHaveBeenCalledWith({ data: expect.objectContaining({
    acao: "PRAZO_EXPIRADO", depois: { data: "2026-12-05", motivo: "O prazo para gerar o pedido passou." },
  }) })
})

it("não duplica o pedido quando a chave da ocorrência já existe", async () => {
  banco.pedido.findFirst.mockResolvedValue({ id: "pedido" })
  banco.assinaturaCliente.update.mockResolvedValue({ proximaGeracaoEm: new Date("2026-12-12T00:00:00Z") })
  expect(await gerarRecorrencia("tenant", "regra", agora)).toBe(false)
  expect(criarPedido).not.toHaveBeenCalled()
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
