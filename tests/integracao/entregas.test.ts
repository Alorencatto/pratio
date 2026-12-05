import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { esquemaCliente } from "@/lib/schemas/cliente"
import { esquemaAtualizarEntrega } from "@/lib/schemas/entrega"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import { criarCliente } from "@/lib/services/clientes"
import { atualizarEntrega, listarEntregasDoDia } from "@/lib/services/entregas"
import { cancelarPedido, criarPedido, transicionarStatus } from "@/lib/services/pedidos"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

async function criarProduto(tenantId: string, nome: string, precoVendaCentavos = 2800) {
  return prisma.produto.create({
    data: { tenantId, nome, precoVendaCentavos, tipo: "MARMITA", ativo: true },
  })
}

describe("taxa fixa e agenda de entregas (RF-601 e RF-603)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("aplica taxa fixa 0 e positiva como snapshot imutável no pedido (RF-601)", async () => {
    const { tenant, user } = await criarTenantDeTeste("Taxa Fixa")
    const prod = await criarProduto(tenant.id, "Marmita Fit", 3000)
    const amanha = somarDias(hojeNoFuso("America/Sao_Paulo"), 2)
    const dono = { userId: user.id, papel: "DONO" as const }

    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { aceitaEntrega: true, aceitaRetirada: true, taxaEntregaPadraoCentavos: 0, antecedenciaMinimaHoras: 0 },
    })

    const cliZero = await criarCliente(tenant.id, esquemaCliente.parse({ nome: "Cliente Zero", telefone: "11933330001" }))
    const resZero = await criarPedido(
      tenant.id,
      dono,
      esquemaCriarPedido.parse({
        clienteId: cliZero.id,
        itens: [{ produtoId: prod.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: amanha,
        taxaEntregaCentavos: 0,
        enderecoEntrega: { logradouro: "Rua Um", numero: "1", bairro: "Centro", cidade: "São Paulo", uf: "SP" },
        confirmarAoCriar: false,
      }),
    )
    expect(resZero.totalCentavos).toBe(3000)

    // Taxa padrão do negócio muda, mas o snapshot do pedido novo usa o valor informado na criação
    await prisma.tenant.update({ where: { id: tenant.id }, data: { taxaEntregaPadraoCentavos: 950 } })
    const cliTaxa = await criarCliente(tenant.id, esquemaCliente.parse({ nome: "Cliente Taxa", telefone: "11933330002" }))
    const resPositiva = await criarPedido(
      tenant.id,
      dono,
      esquemaCriarPedido.parse({
        clienteId: cliTaxa.id,
        itens: [{ produtoId: prod.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: amanha,
        taxaEntregaCentavos: 950,
        enderecoEntrega: { logradouro: "Rua Dois", numero: "2", bairro: "Centro", cidade: "São Paulo", uf: "SP" },
        confirmarAoCriar: false,
      }),
    )
    expect(resPositiva.totalCentavos).toBe(3950)

    // Mudar a taxa depois para R$ 15,00 NÃO altera pedidos já gravados
    await prisma.tenant.update({ where: { id: tenant.id }, data: { taxaEntregaPadraoCentavos: 1500 } })
    const salvo = await prisma.pedido.findUniqueOrThrow({
      where: { id: resPositiva.id },
      select: { taxaEntregaCentavos: true, totalCentavos: true },
    })
    expect(salvo.taxaEntregaCentavos).toBe(950)
    expect(salvo.totalCentavos).toBe(3950)
  })

  it("agrupa entregas do dia por janela e bairro, exclui retiradas/cancelados e respeita máquina de estados e papéis (RF-603)", async () => {
    const a = await criarTenantDeTeste("Entregas A")
    const b = await criarTenantDeTeste("Entregas B")
    const prodA = await criarProduto(a.tenant.id, "Marmita A", 2500)
    const prodB = await criarProduto(b.tenant.id, "Marmita B", 2500)
    const cliA = await criarCliente(a.tenant.id, esquemaCliente.parse({ nome: "Lucia", telefone: "11922220001" }))
    const cliB = await criarCliente(b.tenant.id, esquemaCliente.parse({ nome: "Outro", telefone: "11922220002" }))

    const hoje = hojeNoFuso("America/Sao_Paulo")
    const amanha = somarDias(hoje, 1)
    const donoA = { userId: a.user.id, papel: "DONO" as const }

    // 1. Entrega na janela 12:00-13:00 (Pinheiros) — pronto
    const pPinheiros = await criarPedido(
      a.tenant.id,
      donoA,
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: hoje,
        janelaInicio: "12:00",
        janelaFim: "13:00",
        taxaEntregaCentavos: 800,
        enderecoEntrega: { logradouro: "Rua dos Pinheiros", numero: "50", bairro: "Pinheiros", cidade: "São Paulo", uf: "SP" },
        confirmarAoCriar: true,
      }),
    )
    await transicionarStatus(a.tenant.id, donoA, pPinheiros.id, "EM_PRODUCAO")
    await transicionarStatus(a.tenant.id, donoA, pPinheiros.id, "PRONTO")

    // 2. Entrega na janela 11:00-12:00 (Centro) — confirmado
    await criarPedido(
      a.tenant.id,
      donoA,
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 2 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: hoje,
        janelaInicio: "11:00",
        janelaFim: "12:00",
        taxaEntregaCentavos: 600,
        enderecoEntrega: { logradouro: "Rua Direita", numero: "10", bairro: "Centro", cidade: "São Paulo", uf: "SP" },
        confirmarAoCriar: true,
      }),
    )

    // 3. Retirada hoje (NÃO entra na agenda de entregas)
    await criarPedido(
      a.tenant.id,
      donoA,
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 1 }],
        tipoEntrega: "RETIRADA",
        dataEntrega: hoje,
        taxaEntregaCentavos: 0,
      }),
    )

    // 4. Entrega hoje cancelada (NÃO entra)
    const pCancelado = await criarPedido(
      a.tenant.id,
      donoA,
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: hoje,
        taxaEntregaCentavos: 600,
        enderecoEntrega: { logradouro: "Rua Cancelada", bairro: "Centro", cidade: "São Paulo", uf: "SP" },
      }),
    )
    await cancelarPedido(a.tenant.id, donoA, pCancelado.id, "Cancelado pelo cliente")

    // 5. Entrega de outro dia (NÃO entra em hoje)
    await criarPedido(
      a.tenant.id,
      donoA,
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: amanha,
        taxaEntregaCentavos: 600,
        enderecoEntrega: { logradouro: "Rua Amanhã", bairro: "Centro", cidade: "São Paulo", uf: "SP" },
      }),
    )

    // 6. Entrega do tenant B hoje (isolamento)
    await criarPedido(
      b.tenant.id,
      { userId: b.user.id, papel: "DONO" },
      esquemaCriarPedido.parse({
        clienteId: cliB.id,
        itens: [{ produtoId: prodB.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: hoje,
        taxaEntregaCentavos: 500,
        enderecoEntrega: { logradouro: "Rua B", bairro: "Centro", cidade: "Rio", uf: "RJ" },
      }),
    )

    // Visão DONO: 2 entregas agrupadas em 2 janelas ordenadas
    const agendaDono = await listarEntregasDoDia(a.tenant.id, "DONO", hoje)
    expect(agendaDono.resumo.total).toBe(2)
    expect(agendaDono.grupos.map((g) => g.rotulo)).toEqual(["11:00 às 12:00", "12:00 às 13:00"])
    expect(agendaDono.grupos[0].bairros[0].bairro).toBe("Centro")
    expect(agendaDono.grupos[1].bairros[0].bairro).toBe("Pinheiros")

    // Visão ENTREGADOR: vê apenas PRONTO / SAIU_PARA_ENTREGA / ENTREGUE (1 item)
    const agendaEntregador = await listarEntregasDoDia(a.tenant.id, "ENTREGADOR", hoje)
    expect(agendaEntregador.resumo.total).toBe(1)
    expect(agendaEntregador.itens[0].pedidoId).toBe(pPinheiros.id)

    // Visão COZINHA: 403
    await expect(listarEntregasDoDia(a.tenant.id, "COZINHA", hoje)).rejects.toMatchObject({ status: 403 })

    // PATCH entrega: PRONTO -> EM_ROTA -> ENTREGUE via máquina de estados
    const emRota = await atualizarEntrega(
      a.tenant.id,
      donoA,
      pPinheiros.id,
      esquemaAtualizarEntrega.parse({ status: "EM_ROTA", observacao: "Portão azul" }),
    )
    expect(emRota.statusPedido).toBe("SAIU_PARA_ENTREGA")
    expect(emRota.entrega?.status).toBe("EM_ROTA")
    expect(emRota.entrega?.observacao).toBe("Portão azul")

    // Tenant B não pode alterar entrega do tenant A
    await expect(
      atualizarEntrega(
        b.tenant.id,
        { userId: b.user.id, papel: "DONO" },
        emRota.entrega!.id,
        esquemaAtualizarEntrega.parse({ status: "ENTREGUE" }),
      ),
    ).rejects.toMatchObject({ status: 404 })

    // Pedido cancelado não pode ser atualizado
    await expect(
      atualizarEntrega(a.tenant.id, donoA, pCancelado.id, esquemaAtualizarEntrega.parse({ observacao: "Teste" })),
    ).rejects.toMatchObject({ status: 409, code: "PEDIDO_CANCELADO" })

    const entregue = await atualizarEntrega(
      a.tenant.id,
      donoA,
      emRota.entrega!.id,
      esquemaAtualizarEntrega.parse({ status: "ENTREGUE" }),
    )
    expect(entregue.statusPedido).toBe("ENTREGUE")
    expect(entregue.entrega?.status).toBe("ENTREGUE")
  })

  it("transicionarStatus pelo kanban sincroniza Entrega e a agenda deriva ENTREGUE (#124)", async () => {
    const { tenant, user } = await criarTenantDeTeste("Sync Entrega")
    const prod = await criarProduto(tenant.id, "Marmita Sync", 3000)
    const cli = await criarCliente(tenant.id, esquemaCliente.parse({ nome: "Cliente Sync", telefone: "11944440001" }))
    const hoje = hojeNoFuso("America/Sao_Paulo")
    const dono = { userId: user.id, papel: "DONO" as const }

    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { aceitaEntrega: true, antecedenciaMinimaHoras: 0 },
    })

    const pedido = await criarPedido(
      tenant.id,
      dono,
      esquemaCriarPedido.parse({
        clienteId: cli.id,
        itens: [{ produtoId: prod.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: hoje,
        taxaEntregaCentavos: 500,
        enderecoEntrega: { logradouro: "Rua Sync", numero: "1", bairro: "Centro", cidade: "São Paulo", uf: "SP" },
        confirmarAoCriar: true,
      }),
    )
    await transicionarStatus(tenant.id, dono, pedido.id, "EM_PRODUCAO")
    await transicionarStatus(tenant.id, dono, pedido.id, "PRONTO")
    await transicionarStatus(tenant.id, dono, pedido.id, "SAIU_PARA_ENTREGA")
    await transicionarStatus(tenant.id, dono, pedido.id, "ENTREGUE")

    const entrega = await prisma.entrega.findUniqueOrThrow({ where: { pedidoId: pedido.id } })
    expect(entrega.status).toBe("ENTREGUE")
    expect(entrega.entregueEm).not.toBeNull()

    // Divergência legada: Entrega EM_ROTA com Pedido ENTREGUE — o derivado segue o pedido.
    await prisma.entrega.update({ where: { pedidoId: pedido.id }, data: { status: "EM_ROTA", entregueEm: null } })
    const agenda = await listarEntregasDoDia(tenant.id, "DONO", hoje)
    const item = agenda.itens.find((i) => i.pedidoId === pedido.id)
    expect(item?.statusEntrega).toBe("ENTREGUE")
    expect(agenda.resumo.entregues).toBeGreaterThanOrEqual(1)
    expect(agenda.resumo.total).toBe(
      agenda.resumo.aguardando + agenda.resumo.emRota + agenda.resumo.entregues + agenda.resumo.falhas,
    )
  })
})
