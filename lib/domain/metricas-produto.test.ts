import { describe, expect, it } from "vitest"

import { calcularMetricasDeProduto } from "./metricas-produto"

const DIA = 24 * 60 * 60 * 1000
const MIN = 60 * 1000

describe("calcularMetricasDeProduto (seção 17 / #37)", () => {
  it("calcula ativação em 7 dias, mediana até 1º cardápio, retenção W4 e % de produtos com custo", () => {
    const base = new Date("2026-11-01T12:00:00.000Z")
    const agora = new Date(base.getTime() + 30 * DIA)

    const resultado = calcularMetricasDeProduto({
      agora,
      tenants: [
        { id: "t1", criadoEm: base },
        { id: "t2", criadoEm: base },
        { id: "t3", criadoEm: new Date(agora.getTime() - 2 * DIA) },
      ],
      eventos: [
        // t1: cardápio em 20 min, pedido no dia 2 (ativado) e dia 24 (retido W4)
        { tenantId: "t1", evento: "cardapio_publicado", ocorridoEm: new Date(base.getTime() + 20 * MIN) },
        { tenantId: "t1", evento: "pedido_criado", ocorridoEm: new Date(base.getTime() + 2 * DIA) },
        { tenantId: "t1", evento: "pedido_criado", ocorridoEm: new Date(base.getTime() + 24 * DIA) },
        // t2: cardápio em 40 min, pedido só no dia 10 (não ativado em 7d, não retido W4)
        { tenantId: "t2", evento: "cardapio_publicado", ocorridoEm: new Date(base.getTime() + 40 * MIN) },
        { tenantId: "t2", evento: "pedido_criado", ocorridoEm: new Date(base.getTime() + 10 * DIA) },
        // t3: pedido no dia 1 (ativado), ainda não elegível para W4
        { tenantId: "t3", evento: "pedido_criado", ocorridoEm: new Date(agora.getTime() - 1 * DIA) },
      ],
      produtosAtivos: [
        { tenantId: "t1", temCustoCalculado: true },
        { tenantId: "t1", temCustoCalculado: true },
        { tenantId: "t2", temCustoCalculado: true },
        { tenantId: "t2", temCustoCalculado: false },
      ],
    })

    expect(resultado.totalTenants).toBe(3)
    expect(resultado.ativacao.ativados).toBe(2)
    expect(resultado.ativacao.percentual).toBe(66.7)
    expect(resultado.tempoAtePrimeiroCardapio.medianaMinutos).toBe(30)
    expect(resultado.retencaoW4.elegiveis).toBe(2)
    expect(resultado.retencaoW4.retidos).toBe(1)
    expect(resultado.retencaoW4.percentual).toBe(50)
    expect(resultado.produtosComCusto.comCusto).toBe(3)
    expect(resultado.produtosComCusto.percentual).toBe(75)
    expect(resultado.totaisPorEvento.pedido_criado).toBe(4)
  })

  it("lida com base vazia sem NaN", () => {
    const resultado = calcularMetricasDeProduto({ tenants: [], eventos: [], produtosAtivos: [] })
    expect(resultado.ativacao.percentual).toBe(0)
    expect(resultado.tempoAtePrimeiroCardapio.medianaMinutos).toBeNull()
    expect(resultado.retencaoW4.percentual).toBeNull()
    expect(resultado.produtosComCusto.percentual).toBe(0)
  })
})
