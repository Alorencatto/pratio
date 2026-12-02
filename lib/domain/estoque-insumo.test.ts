import { expect, it } from "vitest"
import { calcularMovimentacaoEstoque } from "./estoque-insumo"

it("RF-802 soma e baixa quantidades decimais exatas e registra o delta da contagem", () => {
  expect(calcularMovimentacaoEstoque("0.1", "ENTRADA", "0.2").saldoAtual.toString()).toBe("0.3")
  expect(calcularMovimentacaoEstoque("0.3", "SAIDA", "0.1").saldoAtual.toString()).toBe("0.2")
  const zerado = calcularMovimentacaoEstoque("1.025", "AJUSTE", "0")
  expect(zerado.saldoAtual.toString()).toBe("0")
  expect(zerado.quantidadeMovimentada.toString()).toBe("1.025")
})
