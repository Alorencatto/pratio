import { describe, expect, it } from "vitest"

import {
  textoDeAlertas,
  textoDeEstoque,
  textoDeMargens,
  textoDePedidoDetalhe,
  textoDePedidos,
  textoDoResumoDiario,
} from "./textos"

describe("textos do assistente", () => {
  it("resume pedidos e estoque em pt-BR", () => {
    expect(textoDePedidos(0, "2026-12-04")).toBe("Nenhum pedido em 04/12/2026.")
    expect(textoDePedidos(2, "2026-12-04")).toBe("2 pedidos em 04/12/2026.")
    expect(textoDePedidos(0, "2026-12-01", "2026-12-07")).toBe("Nenhum pedido de 01/12/2026 a 07/12/2026.")
    expect(textoDePedidos(5, "2026-12-01", "2026-12-07")).toBe("5 pedidos de 01/12/2026 a 07/12/2026.")
    expect(textoDeEstoque(3, true)).toBe("3 insumos abaixo do mínimo.")
    expect(textoDeMargens(1, "2026-12-01", "2026-12-04")).toBe("Margens de 1 produto em 01/12/2026 a 04/12/2026.")
  })

  it("resume o detalhe do pedido com e sem pagamento", () => {
    const base = {
      numero: 8,
      status: "EM_PRODUCAO" as const,
      tipoEntrega: "RETIRADA" as const,
      dataEntrega: "2026-12-06",
      cliente: { nome: "Juliana Prado" },
      totalCentavos: 5000,
      statusPagamento: "PENDENTE" as const,
      pagamentos: [] as { valorCentavos: number; status: "CONFIRMADO" | "ESTORNADO" | "PENDENTE"; metodo: "PIX" }[],
      itens: [{ nomeSnapshot: "Pão", quantidade: 2 }],
    }
    expect(textoDePedidoDetalhe(base, true)).toContain("Não pago")
    expect(textoDePedidoDetalhe(base, true)).toContain("saldo R$")
    expect(textoDePedidoDetalhe(base, false)).not.toContain("Não pago")
    expect(textoDePedidoDetalhe(base, false)).toContain("2× Pão")
  })

  it("monta resumo diário e alertas", () => {
    expect(textoDeAlertas(0, 0, 0)).toBe("Sem alertas no momento.")
    expect(textoDeAlertas(1, 2, 0)).toBe("1 alerta de inflação; 2 insumos abaixo do mínimo.")
    expect(
      textoDoResumoDiario({
        nomeUsuario: "Gabriela",
        nomeNegocio: "Da Gabs",
        data: "2026-12-04",
        pedidos: 14,
        faturamentoCentavos: 124_000,
        entregas: 6,
        alertas: 1,
      }),
    ).toContain("Bom dia, Gabriela")
  })
})
