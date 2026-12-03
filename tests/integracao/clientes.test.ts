import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import {
  esquemaAtualizarCliente,
  esquemaCliente,
  esquemaFiltrosClientes,
  esquemaFiltrosPedidosCliente,
} from "@/lib/schemas/cliente"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import {
  atualizarCliente,
  criarCliente,
  listarClientes,
  listarPedidosDoCliente,
  obterCliente,
} from "@/lib/services/clientes"
import { cancelarPedido, criarPedido } from "@/lib/services/pedidos"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

async function criarProduto(tenantId: string, nome: string, precoVendaCentavos = 2500) {
  return prisma.produto.create({
    data: { tenantId, nome, precoVendaCentavos, tipo: "MARMITA", ativo: true },
  })
}

describe("clientes completos, endereços e histórico (RF-701 e RF-702)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("RF-701: mantém origem, situação e busca nas duas páginas isoladas", async () => {
    const a = (await criarTenantDeTeste("Clientes filtro A")).tenant
    const b = (await criarTenantDeTeste("Clientes filtro B")).tenant
    const clientes = [
      { nome: "Ana A", telefone: "11911110001", origem: "MANUAL" as const },
      { nome: "Ana B", telefone: "11911110002", origem: "MANUAL" as const },
      { nome: "Ana C", telefone: "11911110003", origem: "MANUAL" as const },
      { nome: "Ana Vitrine", telefone: "11911110004", origem: "VITRINE" as const },
      { nome: "Ana inativa", telefone: "11911110005", origem: "MANUAL" as const },
      { nome: "Beatriz", telefone: "11911110006", origem: "MANUAL" as const },
    ]
    for (const cliente of clientes) await criarCliente(a.id, esquemaCliente.parse(cliente))
    await prismaDoTenant(a.id).cliente.updateMany({ where: { nome: "Ana inativa" }, data: { ativo: false } })
    const clienteDeB = await criarCliente(b.id, esquemaCliente.parse({ nome: "Ana B", telefone: "21911110002", origem: "MANUAL" }))
    const filtros = esquemaFiltrosClientes.parse({ busca: "ANA", origem: "MANUAL", ativo: "true", limite: "2" })
    const primeira = await listarClientes(a.id, filtros)
    const segunda = await listarClientes(a.id, { ...filtros, cursor: primeira.proximoCursor! })
    expect(primeira.itens.map((item) => item.nome)).toEqual(["Ana A", "Ana B"])
    expect(segunda.itens.map((item) => item.nome)).toEqual(["Ana C"])
    expect(segunda.proximoCursor).toBeNull()
    expect(primeira.itens.some((item) => item.id === clienteDeB.id)).toBe(false)
    expect((await listarClientes(b.id, filtros)).itens.map((item) => item.id)).toEqual([clienteDeB.id])
    expect((await listarClientes(a.id, { ...filtros, ativo: "false" })).itens.map((item) => item.nome)).toEqual(["Ana inativa"])
  })

  it("normaliza telefone, busca por nome/telefone, pagina por cursor e isola tenants (RF-701)", async () => {
    const a = (await criarTenantDeTeste("Clientes A")).tenant
    const b = (await criarTenantDeTeste("Clientes B")).tenant

    const c1 = await criarCliente(a.id, esquemaCliente.parse({ nome: "Ana Lima", telefone: "+55 (11) 99999-0001" }))
    const c2 = await criarCliente(a.id, esquemaCliente.parse({ nome: "Beatriz Costa", telefone: "(11) 98888-0002" }))
    await criarCliente(b.id, esquemaCliente.parse({ nome: "Bruno Outro", telefone: "(21) 98888-0002" }))

    expect(c1.telefone).toBe("+5511999990001")
    expect(c1.aceitaMarketing).toBe(false)
    expect(c1.consentimentoLgpdEm).toBeNull()

    expect((await listarClientes(a.id, esquemaFiltrosClientes.parse({ busca: "ana", limite: 10 }))).itens).toHaveLength(1)
    expect((await listarClientes(a.id, esquemaFiltrosClientes.parse({ busca: "999990001", limite: 10 }))).itens).toHaveLength(1)
    expect((await listarClientes(b.id, esquemaFiltrosClientes.parse({ busca: "Ana", limite: 10 }))).itens).toHaveLength(0)

    const pag1 = await listarClientes(a.id, esquemaFiltrosClientes.parse({ limite: 1 }))
    expect(pag1.itens.map((x) => x.id)).toEqual([c1.id])
    expect(pag1.proximoCursor).toBe(c1.id)
    const pag2 = await listarClientes(a.id, esquemaFiltrosClientes.parse({ limite: 1, cursor: pag1.proximoCursor! }))
    expect(pag2.itens.map((x) => x.id)).toEqual([c2.id])
    expect(pag2.proximoCursor).toBeNull()

    await expect(
      criarCliente(a.id, esquemaCliente.parse({ nome: "Outra Ana", telefone: "11999990001" })),
    ).rejects.toMatchObject({
      code: "TELEFONE_EM_USO",
      status: 409,
      details: [{ clienteId: c1.id }],
    })
  })

  it("gerencia endereços com padrão único, impede referência cruzada entre clientes/tenants e inativa/reativa (RF-701)", async () => {
    const a = (await criarTenantDeTeste("End A")).tenant
    const b = (await criarTenantDeTeste("End B")).tenant

    const clienteA1 = await criarCliente(
      a.id,
      esquemaCliente.parse({
        nome: "Carla Dias",
        telefone: "11977770001",
        email: "carla@exemplo.com",
        documento: "123.456.789-01",
        observacoes: "Sem pimenta",
        tags: ["VIP"],
        enderecos: [
          { apelido: "Casa", cep: "01310100", logradouro: "Av. Paulista", numero: "100", bairro: "Bela Vista", cidade: "São Paulo", uf: "sp" },
          { apelido: "Trabalho", logradouro: "Rua Augusta", numero: "200", bairro: "Consolação", cidade: "São Paulo", uf: "SP" },
        ],
      }),
    )

    expect(clienteA1.enderecos).toHaveLength(2)
    expect(clienteA1.enderecos.filter((e) => e.padrao)).toHaveLength(1)
    expect(clienteA1.enderecos[0].apelido).toBe("Casa")
    expect(clienteA1.enderecos[0].padrao).toBe(true)

    const clienteA2 = await criarCliente(
      a.id,
      esquemaCliente.parse({
        nome: "Diego Silva",
        telefone: "11977770002",
        enderecos: [{ logradouro: "Rua X", bairro: "Centro", cidade: "São Paulo", uf: "SP", padrao: true }],
      }),
    )
    const clienteB = await criarCliente(
      b.id,
      esquemaCliente.parse({
        nome: "Eva Tenant B",
        telefone: "11977770003",
        enderecos: [{ logradouro: "Rua B", bairro: "Centro", cidade: "Rio", uf: "RJ", padrao: true }],
      }),
    )

    await expect(
      atualizarCliente(
        a.id,
        clienteA1.id,
        esquemaAtualizarCliente.parse({
          nome: clienteA1.nome,
          telefone: clienteA1.telefone,
          enderecos: [
            { id: clienteA2.enderecos[0].id, logradouro: "Invadido", bairro: "Centro", cidade: "SP", uf: "SP", padrao: true },
          ],
        }),
      ),
    ).rejects.toMatchObject({ status: 404, code: "ENDERECO_NAO_ENCONTRADO" })

    await expect(
      atualizarCliente(
        a.id,
        clienteA1.id,
        esquemaAtualizarCliente.parse({
          nome: clienteA1.nome,
          telefone: clienteA1.telefone,
          enderecos: [
            { id: clienteB.enderecos[0].id, logradouro: "Invadido B", bairro: "Centro", cidade: "SP", uf: "SP", padrao: true },
          ],
        }),
      ),
    ).rejects.toMatchObject({ status: 404, code: "ENDERECO_NAO_ENCONTRADO" })

    const segundoId = clienteA1.enderecos[1].id
    const atualizado = await atualizarCliente(
      a.id,
      clienteA1.id,
      esquemaAtualizarCliente.parse({
        nome: "Carla Dias Atualizada",
        telefone: clienteA1.telefone,
        ativo: false,
        enderecos: [
          { id: clienteA1.enderecos[0].id, apelido: "Casa", logradouro: "Av. Paulista", numero: "100", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP", padrao: false },
          { id: segundoId, apelido: "Trabalho", logradouro: "Rua Augusta", numero: "250", bairro: "Consolação", cidade: "São Paulo", uf: "SP", padrao: true },
        ],
      }),
    )
    expect(atualizado.ativo).toBe(false)
    expect(atualizado.enderecos.find((e) => e.id === segundoId)?.padrao).toBe(true)
    expect(atualizado.enderecos.filter((e) => e.padrao)).toHaveLength(1)

    expect((await listarClientes(a.id, esquemaFiltrosClientes.parse({}))).itens.some((c) => c.id === clienteA1.id)).toBe(false)
    expect((await listarClientes(a.id, esquemaFiltrosClientes.parse({ ativo: "false" }))).itens.some((c) => c.id === clienteA1.id)).toBe(true)
    expect((await obterCliente(a.id, clienteA1.id))?.ativo).toBe(false)
    expect(await obterCliente(b.id, clienteA1.id)).toBeNull()
  })

  it("calcula histórico de pedidos paginado e total gasto excluindo cancelados e isolando tenants (RF-702)", async () => {
    const a = await criarTenantDeTeste("Hist A")
    const b = await criarTenantDeTeste("Hist B")
    const prodA = await criarProduto(a.tenant.id, "Marmita Frango", 2500)
    const cliA = await criarCliente(a.tenant.id, esquemaCliente.parse({ nome: "Marcos", telefone: "11966660001" }))
    const hoje = hojeNoFuso("America/Sao_Paulo")
    const amanha = somarDias(hoje, 1)

    const p1 = await criarPedido(
      a.tenant.id,
      { userId: a.user.id, papel: "DONO" },
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 2 }],
        tipoEntrega: "RETIRADA",
        dataEntrega: hoje,
        taxaEntregaCentavos: 0,
      }),
    )
    const p2 = await criarPedido(
      a.tenant.id,
      { userId: a.user.id, papel: "DONO" },
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: amanha,
        taxaEntregaCentavos: 800,
        enderecoEntrega: { logradouro: "Rua Teste", numero: "10", bairro: "Centro", cidade: "SP", uf: "SP" },
      }),
    )
    const p3 = await criarPedido(
      a.tenant.id,
      { userId: a.user.id, papel: "DONO" },
      esquemaCriarPedido.parse({
        clienteId: cliA.id,
        itens: [{ produtoId: prodA.id, quantidade: 4 }],
        tipoEntrega: "RETIRADA",
        dataEntrega: amanha,
        taxaEntregaCentavos: 0,
      }),
    )
    await cancelarPedido(a.tenant.id, { userId: a.user.id, papel: "DONO" }, p3.id, "Cliente desistiu")

    const hist1 = await listarPedidosDoCliente(a.tenant.id, cliA.id, esquemaFiltrosPedidosCliente.parse({ limite: 2 }))
    expect(hist1.itens).toHaveLength(2)
    expect(hist1.proximoCursor).not.toBeNull()
    expect(hist1.resumo.totalPedidosElegiveis).toBe(2)
    expect(hist1.resumo.totalPedidosCancelados).toBe(1)
    expect(hist1.resumo.totalGastoCentavos).toBe(8300)

    const hist2 = await listarPedidosDoCliente(
      a.tenant.id,
      cliA.id,
      esquemaFiltrosPedidosCliente.parse({ limite: 2, cursor: hist1.proximoCursor! }),
    )
    expect(hist2.itens).toHaveLength(1)
    expect(hist2.proximoCursor).toBeNull()
    expect([p1.id, p2.id, p3.id]).toContain(hist2.itens[0].id)

    await expect(
      listarPedidosDoCliente(b.tenant.id, cliA.id, esquemaFiltrosPedidosCliente.parse({})),
    ).rejects.toMatchObject({ status: 404 })
  })
})
