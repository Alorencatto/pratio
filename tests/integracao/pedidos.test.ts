import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { prisma } from "@/lib/prisma"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import { criarCliente } from "@/lib/services/clientes"
import { criarInsumo } from "@/lib/services/insumos"
import { criarPedido, listarPedidos, obterPedido } from "@/lib/services/pedidos"
import { criarProduto } from "@/lib/services/produtos"
import { criarReceita } from "@/lib/services/receitas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import type { DadosInsumo } from "@/lib/schemas/insumo"
import type { DadosProduto } from "@/lib/schemas/produto"
import type { DadosReceita } from "@/lib/schemas/receita"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("pedidos RF-401/402/409", () => {
  beforeAll(limparBanco); afterAll(() => prisma.$disconnect()); beforeEach(limparBanco)
  it("tira snapshots e números atômicos; lista respeita tenant e papel", async () => {
    const { tenant, user } = await criarTenantDeTeste("Pedidos A"), outro = (await criarTenantDeTeste("Pedidos B")).tenant
    const cliente = await criarCliente(tenant.id, { nome: "Ana Lima", telefone: "+5511999990001" })
    const farinha: DadosInsumo = { nome: "Farinha", tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: "G", embalagemQuantidade: 500, embalagemPrecoCentavos: 250, fatorCorrecao: 1, fatorCoccao: 1, ativo: true }
    const insumo = await criarInsumo(tenant.id, user.id, farinha)
    const receita: DadosReceita = { nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true, itens: [{ insumoId: insumo, subReceitaId: null, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 }] }
    const receitaId = await criarReceita(tenant.id, user.id, receita)
    const produtoDados: DadosProduto = { nome: "Bolo", tipo: "DOCE", categoriaId: null, rotuloUnidadeVenda: "un", tempoPreparoMin: null, ativo: true, itens: [{ receitaId, insumoId: null, quantidade: 1, unidade: "UN", ordem: 0 }] }
    const produtoId = await criarProduto(tenant.id, user.id, produtoDados)
    await prismaDoTenant(tenant.id).produto.update({ where: { id: produtoId }, data: { precoVendaCentavos: 1000 } })
    const base = { clienteId: cliente.id, itens: [{ produtoId, quantidade: 2 }], tipoEntrega: "RETIRADA" as const, dataEntrega: "2026-12-01", taxaEntregaCentavos: 0 }
    const pedidos = await Promise.all(Array.from({ length: 20 }, () => criarPedido(tenant.id, { userId: user.id, papel: "DONO" }, esquemaCriarPedido.parse(base))))
    expect(new Set(pedidos.map((p) => p.numero)).size).toBe(20)
    const pedido = await obterPedido(tenant.id, pedidos[0]!.id, "DONO")
    expect(pedido?.subtotalCentavos).toBe(2000)
    expect(pedido?.itens[0]?.precoUnitarioCentavos).toBe(1000)
    expect(await obterPedido(outro.id, pedidos[0]!.id, "DONO")).toBeNull()
    expect((await listarPedidos(outro.id, { limite: 20 }, "DONO")).itens).toHaveLength(0)
    expect((await listarPedidos(tenant.id, { clienteId: cliente.id, limite: 20 }, "COZINHA")).itens[0]?.cliente).not.toHaveProperty("telefone")
  })
})
