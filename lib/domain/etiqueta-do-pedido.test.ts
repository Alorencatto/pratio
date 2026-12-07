import { describe, expect, it } from "vitest"

import { conteudoDaEtiquetaDoPedido, paginarEtiquetaDoPedido } from "./etiqueta-do-pedido"

const retirada = {
  cliente: { nome: "Ana" },
  tipoEntrega: "RETIRADA",
  dataEntrega: "2026-12-07",
  janelaInicio: null,
  janelaFim: null,
  enderecoEntrega: { logradouro: "Rua Antiga" },
  itens: [{ quantidade: 2, nomeSnapshot: "Marmita", observacao: "Sem cebola" }],
  observacoes: "Separar sacolas",
  totalCentavos: 3000,
  pagamentos: [{ valorCentavos: 1000 }],
} as const

const pedido = { ...retirada, itens: [...retirada.itens], pagamentos: [...retirada.pagamentos] }

describe("conteúdo da etiqueta de expedição", () => {
  it("omite o endereço da retirada e imprime saldo, quantidades e observações", () => {
    const linhas = conteudoDaEtiquetaDoPedido(pedido, true)
    expect(linhas).toEqual([
      "Ana", "Retirada · 07/12/2026", expect.stringMatching(/Cobrar R\$\s20,00/),
      "2 × Marmita — Sem cebola", "Observações: Separar sacolas",
    ])
  })

  it("usa o endereço de entrega e a janela, com pagamento configurável", () => {
    const entrega = { ...pedido, tipoEntrega: "ENTREGA" as const, janelaInicio: "12:00", janelaFim: "13:00", pagamentos: [{ valorCentavos: 3000 }] }
    expect(conteudoDaEtiquetaDoPedido(entrega, true)).toEqual(expect.arrayContaining([
      "Entrega · 07/12/2026 · 12:00 às 13:00", "Rua Antiga", "Pago",
    ]))
    expect(conteudoDaEtiquetaDoPedido(entrega, false)).not.toContain("Pago")
  })

  it("continua em outra etiqueta preservando a ordem e todas as linhas quebradas", () => {
    expect(paginarEtiquetaDoPedido(["Ana", "2 × Item\nnome longo", "1 × Suco"], (linha) => linha.split("\n"), 2))
      .toEqual([["Ana", "2 × Item"], ["nome longo", "1 × Suco"]])
  })
})
