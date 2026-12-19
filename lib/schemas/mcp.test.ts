import { describe, expect, it } from "vitest"

import {
  esquemaMcpAgenda,
  esquemaMcpCompraLerItens,
  esquemaMcpListaCompras,
  esquemaMcpMargens,
  esquemaMcpPedidoCancelar,
  esquemaMcpPedidoMudarStatus,
  esquemaMcpPedidoPreparar,
  esquemaMcpPedidoRegistrarPagamento,
  esquemaMcpPedidos,
  esquemaMcpPedidoDetalhe,
  esquemaMcpProducao,
} from "@/lib/schemas/mcp"
import {
  esquemaMcpLotes,
  esquemaMcpMensagemPedido,
  esquemaMcpPeriodoFinanceiro,
  esquemaMcpPeriodoProducao,
} from "@/lib/schemas/mcp-catalogo"

describe("schemas MCP", () => {
  it("aceita status válidos separados por vírgula e rejeita inválido", () => {
    expect(esquemaMcpPedidos.safeParse({ status: "PENDENTE,CONFIRMADO" }).success).toBe(true)
    expect(esquemaMcpPedidos.safeParse({ status: "FOO" }).success).toBe(false)
  })

  it("aceita numero nativo e coerção de string", () => {
    expect(esquemaMcpPedidoDetalhe.parse({ numero: 12 }).numero).toBe(12)
    expect(esquemaMcpPedidoDetalhe.parse({ numero: "12" }).numero).toBe(12)
    expect(esquemaMcpPedidoDetalhe.safeParse({ numero: "abc" }).success).toBe(false)
  })

  it("exige inicio em produção e rejeita dias+ate juntos", () => {
    expect(esquemaMcpProducao.safeParse({}).success).toBe(false)
    expect(esquemaMcpProducao.safeParse({ inicio: "2026-12-12" }).success).toBe(true)
    expect(esquemaMcpListaCompras.safeParse({ dias: 7, ate: "2026-12-20" }).success).toBe(false)
    expect(esquemaMcpListaCompras.parse({ dias: 7 }).dias).toBe(7)
    expect(esquemaMcpListaCompras.parse({ incluirPendentes: true }).incluirPendentes).toBe(true)
  })

  it("agenda aceita data ou mes, nunca os dois", () => {
    expect(esquemaMcpAgenda.safeParse({}).success).toBe(true)
    expect(esquemaMcpAgenda.safeParse({ data: "2026-12-12" }).success).toBe(true)
    expect(esquemaMcpAgenda.safeParse({ mes: "2026-12" }).success).toBe(true)
    expect(esquemaMcpAgenda.safeParse({ data: "2026-12-12", mes: "2026-12" }).success).toBe(false)
    expect(esquemaMcpAgenda.safeParse({ mes: "2026-13" }).success).toBe(false)
  })

  it("status de escrita e itens de compra validam campos", () => {
    expect(esquemaMcpPedidoMudarStatus.parse({ numero: 1, status: "PRONTO" }).status).toBe("PRONTO")
    expect(esquemaMcpPedidoMudarStatus.safeParse({ numero: 1, status: "CANCELADO" }).success).toBe(false)
    const compra = esquemaMcpCompraLerItens.parse({
      itens: [{ descricao: "Farinha", quantidade: 2, unidade: "KG", precoTotal: 18.9 }],
    })
    expect(compra.itens[0]?.precoTotalCentavos).toBe(1890)
  })

  it("pedido preparar exige IDs e endereço em entrega", () => {
    const ok = esquemaMcpPedidoPreparar.parse({
      clienteId: "cli_1",
      itens: [{ produtoId: "prod_1", quantidade: 2 }],
      tipoEntrega: "RETIRADA",
      dataEntrega: "2026-12-20",
      taxaEntregaCentavos: 0,
    })
    expect(ok.clienteId).toBe("cli_1")
    expect(esquemaMcpPedidoPreparar.safeParse({
      clienteId: "cli_1",
      itens: [{ produtoId: "prod_1", quantidade: 1 }],
      tipoEntrega: "ENTREGA",
      dataEntrega: "2026-12-20",
      taxaEntregaCentavos: 500,
    }).success).toBe(false)
  })

  it("aceita cursor e filtros extras em pedidos", () => {
    expect(esquemaMcpPedidos.parse({ cursor: "ped_1", pagamento: "PAGO", clienteId: "cli_1" }).cursor).toBe("ped_1")
    expect(esquemaMcpPedidos.safeParse({ de: "2026-12-20", ate: "2026-12-10" }).success).toBe(false)
  })

  it("limita período de produção a 31 dias e margens a 366", () => {
    expect(esquemaMcpProducao.safeParse({ inicio: "2026-12-01", fim: "2026-12-31" }).success).toBe(true)
    expect(esquemaMcpProducao.safeParse({ inicio: "2026-12-01", fim: "2027-01-02" }).success).toBe(false)
    expect(esquemaMcpProducao.safeParse({ inicio: "2026-12-10", fim: "2026-12-01" }).success).toBe(false)
    expect(esquemaMcpMargens.safeParse({ inicio: "2026-01-01", fim: "2026-12-31" }).success).toBe(true)
    expect(esquemaMcpMargens.safeParse({ inicio: "2026-01-01", fim: "2027-01-03" }).success).toBe(false)
  })

  it("cancelar pedido exige motivo e pagamento aceita centavos", () => {
    expect(esquemaMcpPedidoCancelar.parse({ numero: 4, motivo: "Cliente desistiu" }).motivo).toBe("Cliente desistiu")
    expect(esquemaMcpPedidoCancelar.safeParse({ numero: 4, motivo: "x" }).success).toBe(false)
    expect(esquemaMcpPedidoRegistrarPagamento.parse({ numero: 1, metodo: "PIX", valorCentavos: 1990 }).valorCentavos).toBe(1990)
    expect(esquemaMcpPedidoRegistrarPagamento.parse({ numero: 1, metodo: "PIX", valorReais: 19.9 }).valorCentavos).toBe(1990)
    expect(esquemaMcpPedidoRegistrarPagamento.safeParse({ numero: 1, metodo: "PIX", valorReais: 10, valorCentavos: 1000 }).success).toBe(false)
  })

  it("catálogo expandido valida período financeiro, lotes e mensagem", () => {
    expect(esquemaMcpPeriodoFinanceiro.safeParse({ de: "2026-01-01", ate: "2026-12-31" }).success).toBe(true)
    expect(esquemaMcpPeriodoFinanceiro.safeParse({ de: "2026-01-01", ate: "2027-01-03" }).success).toBe(false)
    expect(esquemaMcpPeriodoProducao.safeParse({ inicio: "2026-12-01", fim: "2027-01-02" }).success).toBe(false)
    expect(esquemaMcpLotes.safeParse({ insumoId: "ins_1", produtoId: "prod_1" }).success).toBe(false)
    expect(esquemaMcpLotes.parse({}).insumoId).toBeUndefined()
    expect(esquemaMcpMensagemPedido.parse({ numero: 7, evento: "LEMBRETE_PAGAMENTO" }).evento).toBe("LEMBRETE_PAGAMENTO")
  })
})
