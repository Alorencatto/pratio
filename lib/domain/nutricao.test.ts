import { describe, expect, it } from "vitest"

import { calcularNutricao, type ComponenteNutricional, type EntradaNutriente } from "./nutricao"

function nutriente(chave: string, valor: string | number | null, estado: EntradaNutriente["estado"] = "CONHECIDO", unidade?: EntradaNutriente["unidade"]): EntradaNutriente {
  return { chave, valor, estado, unidade: unidade ?? (chave === "calorias" ? "KCAL" : "G") }
}

function componente(sobrescrever: Partial<ComponenteNutricional> = {}): ComponenteNutricional {
  return {
    id: "farinha",
    nome: "Farinha",
    quantidade: 100,
    unidade: "G",
    quantidadeEhBruta: false,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    baseNutricional: "CRU",
    nutrientes: [nutriente("calorias", 100), nutriente("proteinas", 10)],
    ...sobrescrever,
  }
}

describe("calcularNutricao (RF-209/RF-1001)", () => {
  it("calcula total, por porção e por 100 g para um ingrediente", () => {
    const resultado = calcularNutricao({ componentes: [componente({ quantidade: 200 })], porcoes: 2 })

    expect(resultado.estado).toBe("COMPLETO")
    expect(resultado.quantidadeFinal?.toString()).toBe("200")
    expect(resultado.porPorcao.get("calorias")?.valor?.toString()).toBe("100")
    expect(resultado.por100.get("calorias")?.valor?.toString()).toBe("100")
  })

  it("soma componentes e representa uma sub-receita já expandida", () => {
    const resultado = calcularNutricao({
      componentes: [
        componente({ id: "arroz", quantidade: 100, nutrientes: [nutriente("calorias", 130)] }),
        componente({ id: "subreceita:molho", quantidade: 50, nutrientes: [nutriente("calorias", 80)] }),
      ],
      porcoes: 1,
    })

    expect(resultado.porPorcao.get("calorias")?.valor?.toString()).toBe("170")
  })

  it("aplica correção e cocção uma vez para base crua", () => {
    const resultado = calcularNutricao({
      componentes: [componente({ quantidade: 100, quantidadeEhBruta: true, fatorCorrecao: 2, fatorCoccao: 0.8 })],
      porcoes: 1,
    })

    expect(resultado.quantidadeFinal?.toString()).toBe("40")
    expect(resultado.porPorcao.get("calorias")?.valor?.toString()).toBe("50")
    expect(resultado.por100.get("calorias")?.valor?.toString()).toBe("125")
    expect(resultado.preparo[0]).toMatchObject({
      quantidadeBruta: expect.anything(),
      aplicouCoccao: true,
    })
    expect(resultado.preparo[0]?.quantidadeBruta.toString()).toBe("100")
    expect(resultado.preparo[0]?.quantidadeLiquida.toString()).toBe("50")
    expect(resultado.preparo[0]?.quantidadePreparada.toString()).toBe("40")
  })

  it("não reaplica cocção quando a referência já é cozida/pronta", () => {
    const resultado = calcularNutricao({
      componentes: [componente({ baseNutricional: "COZIDO", fatorCoccao: 0.8 })],
      porcoes: 1,
    })

    expect(resultado.quantidadeFinal?.toString()).toBe("100")
    expect(resultado.por100.get("calorias")?.valor?.toString()).toBe("100")
  })

  it("mantém zero conhecido, desconhecido e traço distintos", () => {
    const resultado = calcularNutricao({
      componentes: [
        componente({
          nutrientes: [nutriente("calorias", 0), nutriente("fibras", null, "DESCONHECIDO"), nutriente("sodio", null, "TRACO")],
        }),
      ],
      porcoes: 1,
    })

    expect(resultado.porPorcao.get("calorias")?.valor?.toString()).toBe("0")
    expect(resultado.porPorcao.get("calorias")?.estado).toBe("CONHECIDO")
    expect(resultado.porPorcao.get("fibras")).toMatchObject({ valor: null, estado: "DESCONHECIDO" })
    expect(resultado.porPorcao.get("sodio")?.valor?.toString()).toBe("0")
    expect(resultado.porPorcao.get("sodio")?.estado).toBe("TRACO")
    expect(resultado.estado).toBe("INCOMPLETO")
    expect(resultado.faltantes).toEqual(["fibras"])
  })

  it("recusa misturar massa e volume quando o rendimento final não foi informado", () => {
    expect(() =>
      calcularNutricao({
        componentes: [componente(), componente({ id: "leite", unidade: "ML", quantidade: 50 })],
        porcoes: 1,
      }),
    ).toThrow("unidades incompatíveis")
  })

  it("aceita misturar massa e volume quando o rendimento final é informado", () => {
    const resultado = calcularNutricao({
      componentes: [
        componente({ id: "chocolate", quantidade: 200, nutrientes: [nutriente("calorias", 400)] }),
        componente({ id: "azeite", unidade: "ML", quantidade: 10, nutrientes: [nutriente("calorias", 900)] }),
      ],
      porcoes: 1,
      quantidadeFinal: 300,
      unidadeFinal: "G",
    })

    // 200g × 400/100 + 10ml × 900/100 = 800 + 90
    expect(resultado.porPorcao.get("calorias")?.valor?.toString()).toBe("890")
    expect(resultado.por100.get("calorias")?.valor?.toFixed(3)).toBe("296.667")
    expect(resultado.quantidadeFinal?.toString()).toBe("300")
    expect(resultado.unidadeFinal).toBe("G")
    expect(resultado.estado).toBe("COMPLETO")
  })

  it("converte unidades de massa de micronutrientes antes de agregar", () => {
    const resultado = calcularNutricao({
      componentes: [
        componente({ nutrientes: [nutriente("vitamina_c", 1, "CONHECIDO", "MG")] }),
        componente({ nutrientes: [nutriente("vitamina_c", 1000, "CONHECIDO", "UG")] }),
      ],
      porcoes: 1,
    })
    expect(resultado.porPorcao.get("vitamina_c")?.unidade).toBe("MG")
    expect(resultado.porPorcao.get("vitamina_c")?.valor?.toFixed(3)).toBe("2.000")
  })

  it("é determinístico quando recalculado com a mesma entrada", () => {
    const entrada = { componentes: [componente()], porcoes: 1 }
    const primeira = calcularNutricao(entrada)
    const segunda = calcularNutricao(entrada)

    expect(segunda).toEqual(primeira)
  })
})
