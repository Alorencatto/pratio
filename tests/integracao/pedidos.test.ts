import { diaDaquiA } from "./ajudantes-producao"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { prisma } from "@/lib/prisma"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import { criarCliente } from "@/lib/services/clientes"
import { criarInsumo } from "@/lib/services/insumos"
import { cancelarPedido, criarPedido, listarPedidos, obterPedido, transicionarStatus } from "@/lib/services/pedidos"
import { aplicarDesconto, estornarPagamento, registrarPagamento } from "@/lib/services/pagamentos-de-pedido"
import { criarProduto } from "@/lib/services/produtos"
import { criarReceita } from "@/lib/services/receitas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { montarMensagem, registrarEnvioDeMensagem } from "@/lib/services/mensagens-de-pedido"
import { gerarReciboDePedido } from "@/lib/services/recibo-de-pedido"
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
    const base = { clienteId: cliente.id, itens: [{ produtoId, quantidade: 2 }], tipoEntrega: "RETIRADA" as const, dataEntrega: diaDaquiA(1), taxaEntregaCentavos: 0 }
    await expect(criarPedido(tenant.id, { userId: user.id, papel: "DONO" }, esquemaCriarPedido.parse({ ...base, itens: [{ produtoId: "ausente", quantidade: 1 }] }))).rejects.toMatchObject({ code: "PRODUTO_INATIVO" })
    const pedidos = await Promise.all(Array.from({ length: 20 }, () => criarPedido(tenant.id, { userId: user.id, papel: "DONO" }, esquemaCriarPedido.parse(base))))
    expect(new Set(pedidos.map((p) => p.numero)).size).toBe(20)
    expect(Math.min(...pedidos.map((p) => p.numero))).toBe(1)
    const pagina1 = await listarPedidos(tenant.id, { limite: 2 }, "DONO")
    const pagina2 = await listarPedidos(tenant.id, { limite: 2, cursor: pagina1.proximoCursor! }, "DONO")
    expect(pagina1.itens).toHaveLength(2)
    expect(pagina2.itens).toHaveLength(2)
    expect(new Set([...pagina1.itens, ...pagina2.itens].map((item) => item.id)).size).toBe(4)
    const pedido = await obterPedido(tenant.id, pedidos[0]!.id, "DONO")
    expect(pedido?.subtotalCentavos).toBe(2000)
    expect(pedido?.itens[0]?.precoUnitarioCentavos).toBe(1000)
    const cozinha = await obterPedido(tenant.id, pedidos[0]!.id, "COZINHA")
    expect(cozinha?.cliente).not.toHaveProperty("telefone")
    expect(cozinha?.itens[0]?.custoUnitarioCentavos).toBeNull()
    expect(await obterPedido(tenant.id, pedidos[0]!.id, "ENTREGADOR")).toBeNull()
    expect(await obterPedido(outro.id, pedidos[0]!.id, "DONO")).toBeNull()
    expect((await listarPedidos(outro.id, { limite: 20 }, "DONO")).itens).toHaveLength(0)
    expect((await listarPedidos(tenant.id, { clienteId: cliente.id, limite: 20 }, "COZINHA")).itens[0]?.cliente).not.toHaveProperty("telefone")
    const ator = { userId: user.id, papel: "DONO" as const }
    const p = pedidos[0]!
    await transicionarStatus(tenant.id, ator, p.id, "CONFIRMADO")
    await transicionarStatus(tenant.id, ator, p.id, "EM_PRODUCAO")
    await transicionarStatus(tenant.id, ator, p.id, "PRONTO")
    await transicionarStatus(tenant.id, ator, p.id, "ENTREGUE")
    expect((await obterPedido(tenant.id, p.id, "DONO"))?.eventos.map((e) => e.statusNovo)).toEqual(["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "ENTREGUE"])
    const pag1 = await registrarPagamento(tenant.id, ator, p.id, { metodo: "PIX", valorCentavos: 1000 })
    expect(pag1.statusPagamento).toBe("PARCIAL")
    const pag2 = await registrarPagamento(tenant.id, ator, p.id, { metodo: "DINHEIRO", valorCentavos: 1000 })
    expect(pag2.statusPagamento).toBe("PAGO")
    await estornarPagamento(tenant.id, ator, p.id, pag1.pagamento.id, "Lançamento duplicado")
    expect((await estornarPagamento(tenant.id, ator, p.id, pag2.pagamento.id, "Lançamento incorreto")).statusPagamento).toBe("ESTORNADO")
    await prismaDoTenant(tenant.id).modeloMensagem.create({ data: { tenantId: tenant.id, evento: "PEDIDO_CONFIRMADO", texto: "Oi {{cliente}}! Acompanhe: {{link}}" } })
    const mensagem = await montarMensagem(tenant.id, p.id, "PEDIDO_CONFIRMADO")
    expect(mensagem.texto).toBe("Oi Ana Lima!")
    expect(mensagem.href).toContain("https://wa.me/5511999990001?text=")
    await registrarEnvioDeMensagem(tenant.id, user.id, p.id, "PEDIDO_CONFIRMADO")
    expect(await prismaDoTenant(tenant.id).notificacaoLog.count({ where: { pedidoId: p.id, status: "ENVIADA" } })).toBe(1)
    const recibo = await gerarReciboDePedido(tenant.id, p.id)
    expect(Buffer.from(recibo.pdf).subarray(0, 4).toString()).toBe("%PDF")
    await expect(aplicarDesconto(tenant.id, { userId: user.id, papel: "ATENDENTE" }, pedidos[1]!.id, { tipo: "PERCENTUAL", percent: 15 }, "Cliente recorrente")).rejects.toMatchObject({ code: "DESCONTO_ACIMA_DO_LIMITE", status: 403 })
    expect(await aplicarDesconto(tenant.id, ator, pedidos[1]!.id, { tipo: "PERCENTUAL", percent: 15 }, "Cliente recorrente")).toMatchObject({ descontoCentavos: 300, totalCentavos: 1700 })
    await cancelarPedido(tenant.id, ator, pedidos[1]!.id, "Cliente desistiu")
    expect((await obterPedido(tenant.id, pedidos[1]!.id, "DONO"))?.canceladoMotivo).toBe("Cliente desistiu")
  })

  it("RF-203 (#167): recusa produto personalizado no pedido de outro cliente", async () => {
    const { tenant, user } = await criarTenantDeTeste("Pedido personalizado")
    const maria = await criarCliente(tenant.id, { nome: "Maria", telefone: "+5511999990101" })
    const joao = await criarCliente(tenant.id, { nome: "João", telefone: "+5511999990102" })
    const boloDaMaria = await prismaDoTenant(tenant.id).produto.create({ data: { tenantId: tenant.id, nome: "Bolo da Maria", clienteId: maria.id, precoVendaCentavos: 5000, ativo: true } })
    const generico = await prismaDoTenant(tenant.id).produto.create({ data: { tenantId: tenant.id, nome: "Bolo genérico", precoVendaCentavos: 3000, ativo: true } })
    const base = { tipoEntrega: "RETIRADA" as const, dataEntrega: diaDaquiA(1), taxaEntregaCentavos: 0 }

    await expect(criarPedido(tenant.id, { userId: user.id, papel: "DONO" }, esquemaCriarPedido.parse({ ...base, clienteId: joao.id, itens: [{ produtoId: boloDaMaria.id, quantidade: 1 }] }))).rejects.toMatchObject({ code: "PRODUTO_DE_OUTRO_CLIENTE", status: 422 })
    await expect(criarPedido(tenant.id, { userId: user.id, papel: "DONO" }, esquemaCriarPedido.parse({ ...base, clienteId: joao.id, itens: [{ produtoId: generico.id, quantidade: 1 }] }))).resolves.toMatchObject({ numero: expect.any(Number) })
    await expect(criarPedido(tenant.id, { userId: user.id, papel: "DONO" }, esquemaCriarPedido.parse({ ...base, clienteId: maria.id, itens: [{ produtoId: boloDaMaria.id, quantidade: 1 }] }))).resolves.toMatchObject({ numero: expect.any(Number) })
  })

  it("volta o status um passo, desfaz a entrega e audita a reabertura (ADR 0012)", async () => {
    const { tenant, user } = await criarTenantDeTeste("Pedidos Voltar")
    const cliente = await criarCliente(tenant.id, { nome: "Bia Souza", telefone: "+5511999990002" })
    const farinha: DadosInsumo = { nome: "Farinha", tipo: "INGREDIENTE", categoriaId: null, unidadeEntrada: "G", embalagemQuantidade: 500, embalagemPrecoCentavos: 250, fatorCorrecao: 1, fatorCoccao: 1, ativo: true }
    const insumo = await criarInsumo(tenant.id, user.id, farinha)
    const receitaId = await criarReceita(tenant.id, user.id, { nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true, itens: [{ insumoId: insumo, subReceitaId: null, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 }] })
    const produtoId = await criarProduto(tenant.id, user.id, { nome: "Bolo", tipo: "DOCE", categoriaId: null, rotuloUnidadeVenda: "un", tempoPreparoMin: null, ativo: true, itens: [{ receitaId, insumoId: null, quantidade: 1, unidade: "UN", ordem: 0 }] })
    await prismaDoTenant(tenant.id).produto.update({ where: { id: produtoId }, data: { precoVendaCentavos: 1000 } })
    const dono = { userId: user.id, papel: "DONO" as const }
    const p = await criarPedido(tenant.id, dono, esquemaCriarPedido.parse({ clienteId: cliente.id, itens: [{ produtoId, quantidade: 1 }], tipoEntrega: "RETIRADA", dataEntrega: diaDaquiA(1), taxaEntregaCentavos: 0 }))
    const db = prismaDoTenant(tenant.id)

    await transicionarStatus(tenant.id, dono, p.id, "CONFIRMADO")
    await transicionarStatus(tenant.id, dono, p.id, "EM_PRODUCAO")
    await transicionarStatus(tenant.id, dono, p.id, "PRONTO")
    await transicionarStatus(tenant.id, dono, p.id, "EM_PRODUCAO")
    // ADR 0042: saltos livres (ex.: EM_PRODUCAO → PENDENTE) e qualquer papel autenticado.
    await transicionarStatus(tenant.id, dono, p.id, "PENDENTE")
    await transicionarStatus(tenant.id, { userId: user.id, papel: "ATENDENTE" }, p.id, "CONFIRMADO")
    await transicionarStatus(tenant.id, dono, p.id, "EM_PRODUCAO")
    expect((await obterPedido(tenant.id, p.id, "DONO"))?.status).toBe("EM_PRODUCAO")
    const reverso = (await obterPedido(tenant.id, p.id, "DONO"))?.eventos.find(
      (e) => e.statusAnterior === "PRONTO" && e.statusNovo === "EM_PRODUCAO",
    )
    expect(reverso).toMatchObject({ statusAnterior: "PRONTO", statusNovo: "EM_PRODUCAO", descricao: "Status revertido" })

    await db.pedido.update({ where: { id: p.id }, data: { tipoEntrega: "ENTREGA" } })
    await transicionarStatus(tenant.id, dono, p.id, "PRONTO")
    await transicionarStatus(tenant.id, dono, p.id, "SAIU_PARA_ENTREGA")
    expect(await db.entrega.findFirst({ where: { pedidoId: p.id } })).toMatchObject({ status: "EM_ROTA" })
    await transicionarStatus(tenant.id, dono, p.id, "PRONTO")
    expect(await db.entrega.findFirst({ where: { pedidoId: p.id } })).toMatchObject({ status: "AGUARDANDO", saiuEm: null })

    await transicionarStatus(tenant.id, dono, p.id, "SAIU_PARA_ENTREGA")
    await transicionarStatus(tenant.id, dono, p.id, "ENTREGUE")
    await transicionarStatus(tenant.id, { userId: user.id, papel: "GERENTE" }, p.id, "SAIU_PARA_ENTREGA")
    expect(await db.entrega.findFirst({ where: { pedidoId: p.id } })).toMatchObject({ status: "EM_ROTA", entregueEm: null })
    expect(await db.auditLog.count({ where: { entidade: "Pedido", entidadeId: p.id, acao: "REABRIR" } })).toBe(1)
  })
})
