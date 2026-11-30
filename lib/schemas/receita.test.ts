import { describe, expect, it } from "vitest"
import { esquemaReceita } from "@/lib/schemas/receita"

describe("schema de receita RF-201", () => {
  it("aceita rendimento, nome e ao menos um item de origem exclusiva", () => {
    expect(esquemaReceita.safeParse({ nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "KG", perdaPercent: 0, ativo: true, itens: [{ insumoId: "i1", quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 }] }).success).toBe(true)
  })
  it("rejeita item sem origem ou com duas origens e quantidade acima de 3 casas", () => {
    expect(esquemaReceita.safeParse({ nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "KG", perdaPercent: 0, ativo: true, itens: [{ quantidade: 1, unidade: "G", quantidadeEhBruta: true, ordem: 0 }] }).success).toBe(false)
    expect(esquemaReceita.safeParse({ nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "KG", perdaPercent: 0, ativo: true, itens: [{ insumoId: "i", subReceitaId: "r", quantidade: 1, unidade: "G", quantidadeEhBruta: true, ordem: 0 }] }).success).toBe(false)
    expect(esquemaReceita.safeParse({ nome: "Massa", rendimentoQtde: 1, rendimentoUnidade: "KG", perdaPercent: 0, ativo: true, itens: [{ insumoId: "i", quantidade: 1.0001, unidade: "G", quantidadeEhBruta: true, ordem: 0 }] }).success).toBe(false)
  })
})
