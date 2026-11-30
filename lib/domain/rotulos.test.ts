import { describe, expect, it } from "vitest"

import {
  ACAO_PARA_STATUS,
  corDoStatus,
  dataAmigavel,
  ROTULO_METODO_PAGAMENTO,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_PEDIDO,
  ROTULO_TIPO_PRODUTO,
} from "./rotulos"

describe("rótulos pt-BR (RF-402, RF-307, RF-203)", () => {
  it("traduz status de pedido, pagamento, método e tipo de produto", () => {
    expect(ROTULO_STATUS_PEDIDO.EM_PRODUCAO).toBe("Em produção")
    expect(ROTULO_STATUS_PEDIDO.SAIU_PARA_ENTREGA).toBe("Saiu para entrega")
    expect(ROTULO_STATUS_PAGAMENTO.PENDENTE).toBe("Não pago")
    expect(ROTULO_STATUS_PAGAMENTO.PARCIAL).toBe("Pago em parte")
    expect(ROTULO_METODO_PAGAMENTO.PIX).toBe("Pix")
    expect(ROTULO_METODO_PAGAMENTO.CARTAO).toBe("Cartão")
    expect(ROTULO_TIPO_PRODUTO.MARMITA).toBe("Marmita")
    expect(ROTULO_TIPO_PRODUTO.OUTRO).toBe("Outro")
    expect(ACAO_PARA_STATUS.CONFIRMADO).toBe("Confirmar pedido")
    expect(ACAO_PARA_STATUS.EM_PRODUCAO).toBe("Iniciar produção")
    expect(ACAO_PARA_STATUS.ENTREGUE).toBe("Marcar como entregue")
  })

  it("formata datas relativas e curtas sem new Date('YYYY-MM-DD')", () => {
    expect(dataAmigavel("2026-12-02", "2026-12-02")).toBe("Hoje")
    expect(dataAmigavel("2026-12-03", "2026-12-02")).toBe("Amanhã")
    expect(dataAmigavel("2026-12-01", "2026-12-02")).toBe("Ontem")
    expect(dataAmigavel("2026-12-09", "2026-12-02")).toBe("qua., 9 de dez.")
  })

  it("mapeia a variante semântica do StatusDot por status", () => {
    expect(corDoStatus("CANCELADO")).toBe("error")
    expect(corDoStatus("ENTREGUE")).toBe("success")
    expect(corDoStatus("PENDENTE")).toBe("warning")
    expect(corDoStatus("EM_PRODUCAO")).toBe("accent")
  })
})
