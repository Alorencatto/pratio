import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { esquemaAtualizarCliente, esquemaCliente, esquemaFiltrosClientes } from "@/lib/schemas/cliente"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import { atualizarCliente, criarCliente, listarClientes, obterCliente } from "@/lib/services/clientes"
import { criarPedido } from "@/lib/services/pedidos"
import { anonimizarCliente } from "@/lib/services/privacidade-do-cliente"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("consentimento LGPD e opt-in de marketing (RF-703)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("trata cliente legado, aceite explícito, revogação de marketing e cadastro com endereço (RF-703)", async () => {
    const { tenant, user } = await criarTenantDeTeste("LGPD")
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { aceitaEntrega: true, aceitaRetirada: true, taxaEntregaPadraoCentavos: 700, antecedenciaMinimaHoras: 0 },
    })

    // 1. Cliente legado sem consentimento: editar nome NÃO inventa consentimento retroativo
    const legado = await criarCliente(tenant.id, esquemaCliente.parse({ nome: "Legado", telefone: "11955550001" }))
    expect(legado.consentimentoLgpdEm).toBeNull()
    expect(legado.aceitaMarketing).toBe(false)

    const legadoEditado = await atualizarCliente(
      tenant.id,
      legado.id,
      esquemaAtualizarCliente.parse({ nome: "Legado Editado", telefone: legado.telefone }),
      { userId: user.id, papel: "DONO" },
    )
    expect(legadoEditado.consentimentoLgpdEm).toBeNull()
    expect(legadoEditado.aceitaMarketing).toBe(false)

    // 2. Aceite explícito + revogação de marketing
    const comAceite = await atualizarCliente(
      tenant.id,
      legado.id,
      esquemaAtualizarCliente.parse({
        nome: "Legado Editado",
        telefone: legado.telefone,
        consentimentoLgpd: true,
        aceitaMarketing: true,
      }),
      { userId: user.id, papel: "DONO" },
    )
    expect(comAceite.consentimentoLgpdEm).toBeInstanceOf(Date)
    expect(comAceite.aceitaMarketing).toBe(true)

    const revogado = await atualizarCliente(
      tenant.id,
      legado.id,
      esquemaAtualizarCliente.parse({
        nome: "Legado Editado",
        telefone: legado.telefone,
        aceitaMarketing: false,
      }),
      { userId: user.id, papel: "DONO" },
    )
    expect(revogado.consentimentoLgpdEm).not.toBeNull()
    expect(revogado.aceitaMarketing).toBe(false)

    // 3. Cadastro manual com consentimento, marketing e endereço (substitui o antigo checkout público)
    const julia = await criarCliente(
      tenant.id,
      esquemaCliente.parse({
        nome: "Julia Manual",
        telefone: "(11) 94444-0001",
        origem: "MANUAL",
        consentimentoLgpd: true,
        aceitaMarketing: true,
        enderecos: [
          {
            logradouro: "Rua das Flores",
            numero: "50",
            bairro: "Jardins",
            cidade: "São Paulo",
            uf: "SP",
            cep: "01401-000",
            padrao: true,
          },
        ],
      }),
    )

    const lista = await listarClientes(tenant.id, esquemaFiltrosClientes.parse({ busca: "Julia" }))
    expect(lista.itens).toHaveLength(1)
    const detalhe = await obterCliente(tenant.id, lista.itens[0].id)
    expect(detalhe?.origem).toBe("MANUAL")
    expect(detalhe?.consentimentoLgpdEm).toBeInstanceOf(Date)
    expect(detalhe?.aceitaMarketing).toBe(true)
    expect(detalhe?.enderecos).toHaveLength(1)
    expect(detalhe?.enderecos[0].padrao).toBe(true)
    expect(detalhe?.enderecos[0].bairro).toBe("Jardins")
    expect(julia.id).toBe(lista.itens[0].id)

    // Sem marcar marketing no cadastro -> falso por padrão
    const pedro = await criarCliente(
      tenant.id,
      esquemaCliente.parse({
        nome: "Pedro Sem Marketing",
        telefone: "(11) 94444-0002",
        consentimentoLgpd: true,
      }),
    )
    expect(pedro.consentimentoLgpdEm).toBeInstanceOf(Date)
    expect(pedro.aceitaMarketing).toBe(false)

    // Pedido manual com o cliente existente não altera nome, marketing nem inventa endereço
    const prod = await prisma.produto.create({
      data: { tenantId: tenant.id, nome: "Marmita Low Carb", precoVendaCentavos: 3000, tipo: "MARMITA", ativo: true },
    })
    await criarPedido(
      tenant.id,
      { userId: user.id, papel: "DONO" },
      esquemaCriarPedido.parse({
        clienteId: pedro.id,
        itens: [{ produtoId: prod.id, quantidade: 1 }],
        tipoEntrega: "ENTREGA",
        dataEntrega: "2099-01-15",
        taxaEntregaCentavos: 700,
        enderecoEntrega: { logradouro: "Rua Nova", numero: "51", bairro: "Jardins", cidade: "São Paulo", uf: "SP" },
        confirmarAoCriar: false,
      }),
    )
    expect(await obterCliente(tenant.id, pedro.id)).toMatchObject({
      nome: "Pedro Sem Marketing",
      aceitaMarketing: false,
      enderecos: [],
    })
  })
  it("RF-203 (#167): anonimização desvincula produtos personalizados e audita", async () => {
    const { tenant, user } = await criarTenantDeTeste("LGPD produto")
    const cliente = await criarCliente(tenant.id, esquemaCliente.parse({ nome: "Carla", telefone: "+5511999990201", consentimentoLgpd: true }))
    const personalizado = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Bolo da Carla", clienteId: cliente.id, precoVendaCentavos: 4500, ativo: true } })
    const generico = await prisma.produto.create({ data: { tenantId: tenant.id, nome: "Bolo genérico", precoVendaCentavos: 3000, ativo: true } })

    await anonimizarCliente(tenant.id, user.id, cliente.id)

    const produtos = await prisma.produto.findMany({ where: { tenantId: tenant.id }, orderBy: { nome: "asc" } })
    expect(produtos.map((produto) => produto.nome)).toEqual(["Bolo da Carla", "Bolo genérico"])
    expect(produtos.every((produto) => produto.clienteId === null)).toBe(true)
    expect(produtos.some((produto) => produto.id === personalizado.id)).toBe(true)
    expect(produtos.some((produto) => produto.id === generico.id)).toBe(true)
    const auditoria = await prisma.auditLog.findFirst({ where: { tenantId: tenant.id, entidade: "Produto", entidadeId: personalizado.id, acao: "DESVINCULAR_CLIENTE_ANONIMIZADO" } })
    expect(auditoria).toMatchObject({ userId: user.id })
  })
})
