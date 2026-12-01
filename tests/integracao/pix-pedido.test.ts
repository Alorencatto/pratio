import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { crc16Pix } from "@/lib/domain/pix"
import { prisma } from "@/lib/prisma"
import { estornarPagamento, registrarPagamento } from "@/lib/services/pagamentos-de-pedido"
import { obterPedidoAcompanhado } from "@/lib/services/vitrine-publica"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { limparBanco } from "./ajudantes"
import { montarCenarioDeProducao } from "./ajudantes-producao"

const CONFIGURACAO_PIX = { chavePix: "52998224725", pixNomeRecebedor: "Cozinha da Ana", pixCidadeRecebedor: "Sao Paulo" }

/** RF-311: Pix estático na página pública de acompanhamento (que o checkout abre ao confirmar o pedido). */
describe("Pix estático do pedido (RF-311)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  async function cenario(nome: string, configuracao: Record<string, string | null> = CONFIGURACAO_PIX) {
    const base = await montarCenarioDeProducao(nome)
    await prismaDoTenant(base.tenant.id).tenant.update({ where: { id: base.tenant.id }, data: configuracao })
    const criado = await base.pedido(1, 2, "PENDENTE") // 2 × R$ 10,00 = R$ 20,00
    const { publicToken } = await prismaDoTenant(base.tenant.id).pedido.findFirstOrThrow({
      where: { id: criado.id },
      select: { publicToken: true },
    })
    return { ...base, criado, publicToken }
  }

  it("gera o código do total com o txid do pedido e CRC válido", async () => {
    const { tenant, publicToken, criado } = await cenario("Pix total")

    const acompanhado = await obterPedidoAcompanhado(publicToken, tenant.slug)

    expect(acompanhado?.pix?.valorCentavos).toBe(2000)
    const codigo = acompanhado!.pix!.copiaECola
    expect(codigo).toContain("540520.00")
    expect(codigo).toContain(`0509PED${String(criado.numero).padStart(6, "0")}`)
    expect(codigo).toContain("52998224725")
    expect(codigo.slice(-4)).toBe(crc16Pix(codigo.slice(0, -4)))
  })

  it("gerar o código não altera status, pagamentos nem auditoria (RF-305)", async () => {
    const { tenant, publicToken, criado } = await cenario("Pix leitura")
    const db = prismaDoTenant(tenant.id)
    const antes = { auditoria: await db.auditLog.count(), eventos: await db.pedidoEvento.count() }

    await obterPedidoAcompanhado(publicToken, tenant.slug)
    await obterPedidoAcompanhado(publicToken, tenant.slug)

    const pedido = await db.pedido.findFirstOrThrow({ where: { id: criado.id }, select: { status: true, statusPagamento: true } })
    expect(pedido).toEqual({ status: "PENDENTE", statusPagamento: "PENDENTE" })
    expect(await db.pagamento.count()).toBe(0)
    expect({ auditoria: await db.auditLog.count(), eventos: await db.pedidoEvento.count() }).toEqual(antes)
  })

  it("cobra só o saldo depois de pagamento parcial e some quando o pedido é quitado", async () => {
    const { tenant, ator, criado, publicToken } = await cenario("Pix saldo")

    await registrarPagamento(tenant.id, ator, criado.id, { metodo: "PIX", valorCentavos: 800 })
    const parcial = await obterPedidoAcompanhado(publicToken, tenant.slug)
    expect(parcial?.statusPagamento).toBe("PARCIAL")
    expect(parcial?.pix?.valorCentavos).toBe(1200)
    expect(parcial?.pix?.copiaECola).toContain("540512.00")

    await registrarPagamento(tenant.id, ator, criado.id, { metodo: "DINHEIRO", valorCentavos: 1200 })
    const quitado = await obterPedidoAcompanhado(publicToken, tenant.slug)
    expect(quitado?.statusPagamento).toBe("PAGO")
    expect(quitado?.pix).toBeNull()
  })

  it("RF-413 cobra sinal, depois saldo, e volta a cobrar sinal após estorno", async () => {
    const { tenant, ator, criado, publicToken } = await cenario("Sinal")
    const db = prismaDoTenant(tenant.id)
    await db.pedido.update({ where: { id: criado.id }, data: { sinalPercentual: 30, sinalCentavos: 600 } })
    const consultar = () => obterPedidoAcompanhado(publicToken, tenant.slug)
    expect((await consultar())?.pix?.valorCentavos).toBe(600)
    await registrarPagamento(tenant.id, ator, criado.id, { metodo: "PIX", valorCentavos: 200 })
    expect((await consultar())?.pix?.valorCentavos).toBe(400)
    await registrarPagamento(tenant.id, ator, criado.id, { metodo: "PIX", valorCentavos: 400 })
    expect(await consultar()).toMatchObject({ status: "PENDENTE", statusPagamento: "PARCIAL", pix: { valorCentavos: 1400 } })
    const pagamento = await db.pagamento.findFirstOrThrow({ where: { pedidoId: criado.id, valorCentavos: 400 } })
    await estornarPagamento(tenant.id, ator, criado.id, pagamento.id, "Pagamento devolvido")
    expect((await consultar())?.pix?.valorCentavos).toBe(400)
    await registrarPagamento(tenant.id, ator, criado.id, { metodo: "PIX", valorCentavos: 1800 })
    expect(await consultar()).toMatchObject({ status: "PENDENTE", statusPagamento: "PAGO", pix: null })
    expect(await obterPedidoAcompanhado(publicToken, "outro-negocio")).toBeNull()
  })

  it("não oferece Pix para pedido cancelado", async () => {
    const { tenant, criado, publicToken } = await cenario("Pix cancelado")
    await prismaDoTenant(tenant.id).pedido.update({ where: { id: criado.id }, data: { status: "CANCELADO" } })

    expect((await obterPedidoAcompanhado(publicToken, tenant.slug))?.pix).toBeNull()
  })

  it("negócio que só informou a chave (sem recebedor) não gera QR e mantém a chave em texto", async () => {
    const { tenant, publicToken } = await cenario("Pix legado", { chavePix: "52998224725", pixNomeRecebedor: null, pixCidadeRecebedor: null })

    const acompanhado = await obterPedidoAcompanhado(publicToken, tenant.slug)

    expect(acompanhado?.pix).toBeNull()
    expect(acompanhado?.chavePix).toBe("52998224725")
  })

  it("chave fora do padrão (dado legado) não gera QR nem quebra o acompanhamento", async () => {
    const { tenant, publicToken } = await cenario("Pix chave livre", { ...CONFIGURACAO_PIX, chavePix: "chave-secreta-pix-42" })

    const acompanhado = await obterPedidoAcompanhado(publicToken, tenant.slug)

    expect(acompanhado?.pix).toBeNull()
    expect(acompanhado?.numero).toBeGreaterThan(0)
  })

  it("não expõe pagamentos e isola o recebedor por tenant", async () => {
    const a = await cenario("Pix A")
    const b = await cenario("Pix B", { chavePix: "ana@doces.com", pixNomeRecebedor: "Doces do B", pixCidadeRecebedor: "Recife" })

    const doA = await obterPedidoAcompanhado(a.publicToken, a.tenant.slug)
    const doB = await obterPedidoAcompanhado(b.publicToken, b.tenant.slug)

    expect(doA).not.toHaveProperty("pagamentos")
    expect(doA?.pix?.copiaECola).toContain("52998224725")
    expect(doA?.pix?.copiaECola).not.toContain("ana@doces.com")
    expect(doB?.pix?.copiaECola).toContain("ana@doces.com")
    expect(doB?.pix?.copiaECola).toContain("Doces do B")
    expect(doB?.pix?.copiaECola).not.toContain("52998224725")
    // O token de um negócio não abre o pedido pelo endereço de outro.
    expect(await obterPedidoAcompanhado(a.publicToken, b.tenant.slug)).toBeNull()
  })
})
