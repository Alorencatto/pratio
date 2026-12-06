import { afterAll, beforeEach, describe, expect, it } from "vitest"

import { criarCliente } from "@/lib/services/clientes"
import { criarInsumo } from "@/lib/services/insumos"
import { criarPedido } from "@/lib/services/pedidos"
import { listarProdutosParaCardapio, criarCardapio } from "@/lib/services/cardapios"
import { anonimizarCliente } from "@/lib/services/privacidade-do-cliente"
import { criarProduto, duplicarProduto, listarProdutos } from "@/lib/services/produtos"
import { esquemaFiltrosProdutos } from "@/lib/schemas/produto"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { hojeNoFuso, somarDias } from "@/lib/domain/datas"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("produto personalizado (#167)", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  async function base() {
    const { tenant, user } = await criarTenantDeTeste("ProdutoCliente")
    const insumo = await criarInsumo(tenant.id, user.id, {
      nome: "Farinha", tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: "G",
      embalagemQuantidade: 500, embalagemPrecoCentavos: 250, fatorCorrecao: 1, fatorCoccao: 1, ativo: true,
    })
    const maria = await criarCliente(tenant.id, { nome: "Maria", telefone: "+5511999900001" })
    const joao = await criarCliente(tenant.id, { nome: "João", telefone: "+5511999900002" })
    const item = { insumoId: insumo, receitaId: null, quantidade: 1, unidade: "G" as const, ordem: 0 }
    return { tenant, user, maria, joao, item }
  }

  it("aceita o mesmo nome para clientes diferentes e bloqueia genéricos duplicados", async () => {
    const { tenant, user, maria, joao, item } = await base()
    await criarProduto(tenant.id, user.id, {
      nome: "Bolo personalizado", tipo: "DOCE", categoriaId: null, clienteId: maria.id,
      rotuloUnidadeVenda: "un", ativo: true, itens: [item],
    })
    await criarProduto(tenant.id, user.id, {
      nome: "Bolo personalizado", tipo: "DOCE", categoriaId: null, clienteId: joao.id,
      rotuloUnidadeVenda: "un", ativo: true, itens: [item],
    })
    await criarProduto(tenant.id, user.id, {
      nome: "Bolo genérico", tipo: "DOCE", categoriaId: null, clienteId: null,
      rotuloUnidadeVenda: "un", ativo: true, itens: [item],
    })
    await expect(criarProduto(tenant.id, user.id, {
      nome: "Bolo genérico", tipo: "DOCE", categoriaId: null,
      rotuloUnidadeVenda: "un", ativo: true, itens: [item],
    })).rejects.toMatchObject({ status: 409, code: "NOME_EM_USO" })
  })

  it("filtra por cliente e sem cliente; recusa cliente de outro tenant", async () => {
    const a = await base()
    const b = await criarTenantDeTeste("Outro")
    const idA = await criarProduto(a.tenant.id, a.user.id, {
      nome: "Da Maria", tipo: "DOCE", categoriaId: null, clienteId: a.maria.id,
      rotuloUnidadeVenda: "un", ativo: true, itens: [a.item],
    })
    await criarProduto(a.tenant.id, a.user.id, {
      nome: "Genérico", tipo: "DOCE", categoriaId: null,
      rotuloUnidadeVenda: "un", ativo: true, itens: [a.item],
    })
    const porMaria = await listarProdutos(a.tenant.id, esquemaFiltrosProdutos.parse({ clienteId: a.maria.id }), false)
    expect(porMaria.itens.map((p) => p.id)).toEqual([idA])
    expect(porMaria.itens[0]?.cliente?.nome).toBe("Maria")
    const genéricos = await listarProdutos(a.tenant.id, esquemaFiltrosProdutos.parse({ semCliente: "true" }), false)
    expect(genéricos.itens.map((p) => p.nome)).toEqual(["Genérico"])
    await expect(criarProduto(a.tenant.id, a.user.id, {
      nome: "Invasor", tipo: "DOCE", categoriaId: null, clienteId: b.user.id,
      rotuloUnidadeVenda: "un", ativo: true, itens: [a.item],
    })).rejects.toMatchObject({ status: 404 })
  })

  it("duplica mantendo cliente; anonimização desvincula; pedido e cardápio respeitam D4", async () => {
    const { tenant, user, maria, joao, item } = await base()
    const personalizado = await criarProduto(tenant.id, user.id, {
      nome: "Kit Maria", tipo: "KIT", categoriaId: null, clienteId: maria.id,
      rotuloUnidadeVenda: "un", ativo: true, itens: [item], precoVendaCentavos: 2000,
    })
    const copiaId = await duplicarProduto(tenant.id, user.id, personalizado)
    const copia = await prismaDoTenant(tenant.id).produto.findUniqueOrThrow({ where: { id: copiaId } })
    expect(copia.clienteId).toBe(maria.id)

    const amanha = somarDias(hojeNoFuso("America/Sao_Paulo"), 1)
    await expect(criarPedido(tenant.id, { userId: user.id, papel: "DONO" }, {
      clienteId: joao.id,
      itens: [{ produtoId: personalizado, quantidade: 1 }],
      tipoEntrega: "RETIRADA",
      dataEntrega: amanha,
      taxaEntregaCentavos: 0,
      confirmarAoCriar: false,
    })).rejects.toMatchObject({ status: 422, code: "PRODUTO_DE_OUTRO_CLIENTE" })

    expect((await listarProdutosParaCardapio(tenant.id)).some((p) => p.id === personalizado)).toBe(false)
    await expect(criarCardapio(tenant.id, user.id, {
      titulo: "Semana",
      tipo: "SEMANA",
      dataInicio: amanha,
      dataFim: amanha,
      itens: [{ produtoId: personalizado }],
    })).rejects.toMatchObject({ status: 422, code: "PRODUTO_PERSONALIZADO" })

    await anonimizarCliente(tenant.id, user.id, maria.id)
    const desvinculado = await prismaDoTenant(tenant.id).produto.findUniqueOrThrow({ where: { id: personalizado } })
    expect(desvinculado.clienteId).toBeNull()
    expect(await prismaDoTenant(tenant.id).auditLog.count({
      where: { entidadeId: maria.id, acao: "DESVINCULAR_PRODUTOS" },
    })).toBe(1)
  })
})
