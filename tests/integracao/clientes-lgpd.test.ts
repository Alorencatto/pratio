import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { esquemaCheckoutPublico, esquemaSalvarCardapio } from "@/lib/schemas/cardapio"
import { esquemaAtualizarCliente, esquemaCliente, esquemaFiltrosClientes } from "@/lib/schemas/cliente"
import { criarCardapio, publicarCardapio } from "@/lib/services/cardapios"
import { atualizarCliente, criarCliente, listarClientes, obterCliente } from "@/lib/services/clientes"
import { criarPedidoDaVitrine } from "@/lib/services/pedidos"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("consentimento LGPD e opt-in de marketing (RF-703)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("trata cliente legado, aceite explícito, revogação de marketing e checkout público (RF-703)", async () => {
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

    // 3. Checkout público: registra consentimentoLgpdEm, opt-in separado e salva endereço no cliente
    const prod = await prisma.produto.create({
      data: { tenantId: tenant.id, nome: "Marmita Low Carb", precoVendaCentavos: 3000, tipo: "MARMITA", ativo: true },
    })
    const amanha = somarDias(hojeNoFuso("America/Sao_Paulo"), 2)
    const cardapio = await criarCardapio(
      tenant.id,
      user.id,
      esquemaSalvarCardapio.parse({
        titulo: "Cardápio Semana",
        tipo: "SEMANA",
        dataInicio: amanha,
        dataFim: somarDias(amanha, 3),
        itens: [{ produtoId: prod.id }],
      }),
    )
    await publicarCardapio(tenant.id, user.id, cardapio.id)
    const cardapioItemId = (
      await prisma.cardapioItem.findFirstOrThrow({ where: { cardapioId: cardapio.id }, select: { id: true } })
    ).id

    await criarPedidoDaVitrine(
      tenant.id,
      cardapio.id,
      "chave-idempotente-s7-lgpd-0001",
      esquemaCheckoutPublico.parse({
        cardapioId: cardapio.id,
        nome: "Julia Vitrine",
        telefone: "(11) 94444-0001",
        dataEntrega: amanha,
        tipoEntrega: "ENTREGA",
        enderecoEntrega: {
          logradouro: "Rua das Flores",
          numero: "50",
          bairro: "Jardins",
          cidade: "São Paulo",
          uf: "SP",
          cep: "01401-000",
        },
        itens: [{ cardapioItemId, quantidade: 1 }],
        consentimentoLgpd: true,
        aceitaMarketing: true,
      }),
    )

    const lista = await listarClientes(tenant.id, esquemaFiltrosClientes.parse({ busca: "Julia" }))
    expect(lista.itens).toHaveLength(1)
    const detalhe = await obterCliente(tenant.id, lista.itens[0].id)
    expect(detalhe?.origem).toBe("VITRINE")
    expect(detalhe?.consentimentoLgpdEm).toBeInstanceOf(Date)
    expect(detalhe?.aceitaMarketing).toBe(true)
    expect(detalhe?.enderecos).toHaveLength(1)
    expect(detalhe?.enderecos[0].padrao).toBe(true)
    expect(detalhe?.enderecos[0].bairro).toBe("Jardins")

    // Sem marcar marketing no checkout -> falso por padrão
    await criarPedidoDaVitrine(
      tenant.id,
      cardapio.id,
      "chave-idempotente-s7-lgpd-0002",
      esquemaCheckoutPublico.parse({
        cardapioId: cardapio.id,
        nome: "Pedro Sem Marketing",
        telefone: "(11) 94444-0002",
        dataEntrega: amanha,
        tipoEntrega: "RETIRADA",
        itens: [{ cardapioItemId, quantidade: 1 }],
        consentimentoLgpd: true,
      }),
    )
    const pedro = (await listarClientes(tenant.id, esquemaFiltrosClientes.parse({ busca: "Pedro" }))).itens[0]
    expect(pedro.consentimentoLgpdEm).toBeInstanceOf(Date)
    expect(pedro.aceitaMarketing).toBe(false)

    await criarPedidoDaVitrine(
      tenant.id, cardapio.id, "chave-idempotente-s7-lgpd-0003",
      esquemaCheckoutPublico.parse({
        cardapioId: cardapio.id, nome: "Outro nome no checkout", telefone: "(11) 94444-0002",
        dataEntrega: amanha, tipoEntrega: "ENTREGA",
        enderecoEntrega: { logradouro: "Rua Nova", numero: "51", bairro: "Jardins", cidade: "São Paulo", uf: "SP" },
        itens: [{ cardapioItemId, quantidade: 1 }], consentimentoLgpd: true, aceitaMarketing: true,
      }),
    )
    expect(await obterCliente(tenant.id, pedro.id)).toMatchObject({
      nome: "Pedro Sem Marketing", aceitaMarketing: false, enderecos: [],
    })
  })
})
