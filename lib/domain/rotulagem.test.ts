import { describe, expect, it } from "vitest"

import { validarProntidaParaEtiqueta, type EntradaRotulagem } from "./rotulagem"

const obrigatorios = ["calorias", "carboidratos", "acucares_totais", "acucares_adicionados", "proteinas", "gorduras", "gorduras_saturadas", "gorduras_trans", "fibras", "sodio"]
function entrada(sobrescrever: Partial<EntradaRotulagem> = {}): EntradaRotulagem {
  return {
    produto: { tipo: "MARMITA", validadeDias: 5, pesoLiquidoG: 300, porcaoQuantidade: 300, porcaoUnidade: "G", porcoesPorEmbalagem: 1, medidaCaseira: "1 embalagem", ingredientes: ["Arroz"], estadoAlergenico: "REVISADO" },
    negocio: { nome: "Negócio", documento: "123" },
    calculo: { estado: "COMPLETO", quantidadeFinal: 300, unidadeFinal: "G", nutrientes: obrigatorios.map((chave) => ({ chave, valorPor100: 1, valorPorPorcao: 1, unidade: "G" as const, estado: "CONHECIDO" as const })) },
    ...sobrescrever,
  }
}

function com(alteracao: { produto?: Partial<EntradaRotulagem["produto"]>; negocio?: Partial<EntradaRotulagem["negocio"]>; calculo?: Partial<NonNullable<EntradaRotulagem["calculo"]>> | null }): EntradaRotulagem {
  const base = entrada()
  return { ...base, produto: { ...base.produto, ...alteracao.produto }, negocio: { ...base.negocio, ...alteracao.negocio }, calculo: alteracao.calculo === null ? null : { ...base.calculo!, ...alteracao.calculo } }
}

describe("prontidão regulatória da etiqueta (RF-211)", () => {
  it("aceita produto completo, inclusive zero conhecido e traço explícito", () => {
    const dados = com({ calculo: { nutrientes: obrigatorios.map((chave) => ({ chave, valorPor100: chave === "fibras" ? 0 : 1, valorPorPorcao: chave === "fibras" ? 0 : 1, unidade: "G" as const, estado: chave === "sodio" ? "TRACO" as const : "CONHECIDO" as const })) } })
    expect(validarProntidaParaEtiqueta(dados)).toMatchObject({ pronta: true, bloqueios: [] })
  })

  it("bloqueia faltantes, desconhecido, stale, porção, ingredientes, alergênicos e dados do produtor", () => {
    const base = entrada()
    const casos: Array<[string, Parameters<typeof com>[0]]> = [
      ["NUTRIENTE_OBRIGATORIO_AUSENTE", { calculo: { nutrientes: base.calculo!.nutrientes.filter((n) => n.chave !== "sodio") } }],
      ["NUTRIENTE_OBRIGATORIO_AUSENTE", { calculo: { nutrientes: base.calculo!.nutrientes.map((n) => n.chave === "sodio" ? { ...n, estado: "DESCONHECIDO" as const, valorPor100: null } : n) } }],
      ["NUTRICAO_DESATUALIZADA", { calculo: { estado: "DESATUALIZADO" } }],
      ["PORCAO_INVALIDA", { produto: { porcaoQuantidade: null } }],
      ["INGREDIENTES_AUSENTES", { produto: { ingredientes: [] } }],
      ["ALERGENICOS_PENDENTES", { produto: { estadoAlergenico: "PENDENTE" } }],
      ["IDENTIFICACAO_PRODUTOR_AUSENTE", { negocio: { nome: "", documento: null } }],
      ["VALIDADE_AUSENTE", { produto: { validadeDias: null } }],
      ["TIPO_NAO_SUPORTADO", { produto: { tipo: "KIT" } }],
    ]
    for (const [codigo, alteracao] of casos) expect(validarProntidaParaEtiqueta(com(alteracao)).bloqueios.map((item) => item.codigo)).toContain(codigo)
  })
})
