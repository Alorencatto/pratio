import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import { criarBloqueio, conferirAgendaDoPedido, obterAgendaDoMes, salvarFuncionamento } from "@/lib/services/agenda"
import { criarCliente } from "@/lib/services/clientes"
import { criarPedido, obterPedido } from "@/lib/services/pedidos"
import { criarProduto } from "@/lib/services/produtos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import type { DadosProduto } from "@/lib/schemas/produto"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const produtoBase = (nome: string): DadosProduto => ({
  nome, tipo: "DOCE", categoriaId: null, rotuloUnidadeVenda: "un", tempoPreparoMin: null, ativo: true, itens: [],
})

describe("agenda RF-416", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("mostra situação do mês, avisa capacidade e isola bloqueios", async () => {
    const a = await criarTenantDeTeste("Agenda A")
    const b = await criarTenantDeTeste("Agenda B")
    await salvarFuncionamento(a.tenant.id, a.user.id, { diasFuncionamento: [1, 2, 3, 4, 5], capacidadePedidosDia: 1, capacidadeUnidadesDia: null })
    const produtoId = await criarProduto(a.tenant.id, a.user.id, produtoBase("Bolo"))
    await prismaDoTenant(a.tenant.id).produto.update({ where: { id: produtoId }, data: { precoVendaCentavos: 2000, capacidadeDiaria: 20 } })
    const cliente = await criarCliente(a.tenant.id, { nome: "Lia", telefone: "+5511999990101" })
    const data = "2026-12-07"
    const pedido = await criarPedido(a.tenant.id, { userId: a.user.id, papel: "DONO" }, esquemaCriarPedido.parse({
      clienteId: cliente.id, itens: [{ produtoId, quantidade: 18 }], tipoEntrega: "RETIRADA", dataEntrega: data, taxaEntregaCentavos: 0, aceitarAvisos: true,
    }))
    const mes = await obterAgendaDoMes(a.tenant.id, "DONO", { mes: "2026-12" })
    const dia = mes.dias.find((item) => item.data === data)
    expect(dia?.pedidos).toBe(1)
    expect(dia?.unidades).toBe(18)
    expect(dia?.situacao).toBe("LOTADO")
    expect(mes.dias.find((item) => item.data === "2026-12-06")?.situacao).toBe("FECHADO")

    const avisos = await conferirAgendaDoPedido(a.tenant.id, { data, itens: [{ produtoId, quantidade: 5 }] })
    expect(avisos.some((aviso) => aviso.code === "DIA_LOTADO")).toBe(true)
    expect(avisos.some((aviso) => aviso.code === "CAPACIDADE_PRODUTO")).toBe(true)

    await expect(criarPedido(a.tenant.id, { userId: a.user.id, papel: "DONO" }, esquemaCriarPedido.parse({
      clienteId: cliente.id, itens: [{ produtoId, quantidade: 1 }], tipoEntrega: "RETIRADA", dataEntrega: data, taxaEntregaCentavos: 0, aceitarAvisos: false,
    }))).rejects.toMatchObject({ code: "AVISOS_DA_AGENDA" })

    const aceito = await criarPedido(a.tenant.id, { userId: a.user.id, papel: "DONO" }, esquemaCriarPedido.parse({
      clienteId: cliente.id, itens: [{ produtoId, quantidade: 1 }], tipoEntrega: "RETIRADA", dataEntrega: data, taxaEntregaCentavos: 0, aceitarAvisos: true,
    }))
    const detalhe = await obterPedido(a.tenant.id, aceito.id, "DONO")
    expect(detalhe?.eventos.some((evento) => evento.tipo === "CAPACIDADE")).toBe(true)

    await criarBloqueio(a.tenant.id, a.user.id, { inicio: "2026-12-24", fim: "2027-01-02", motivo: "Férias" })
    const ferias = await conferirAgendaDoPedido(a.tenant.id, { data: "2026-12-26", itens: [{ produtoId, quantidade: 1 }] })
    expect(ferias.some((aviso) => aviso.mensagem === "Dia bloqueado: Férias")).toBe(true)
    expect(await prismaDoTenant(b.tenant.id).bloqueioAgenda.findMany()).toEqual([])
    expect(pedido.id).toBeTruthy()
  })

  it("cozinha vê a agenda sem faturamento", async () => {
    const a = await criarTenantDeTeste("Agenda cozinha")
    const mes = await obterAgendaDoMes(a.tenant.id, "COZINHA", { mes: "2026-12" })
    expect(mes.dias.every((dia) => dia.faturamentoCentavos === null)).toBe(true)
  })
})
