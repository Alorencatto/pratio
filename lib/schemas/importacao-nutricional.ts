import Decimal from "decimal.js"
import { z } from "zod"

const estadosNutricionais = ["CONHECIDO", "TRACO", "DESCONHECIDO"] as const
const unidadesNutricionais = ["KCAL", "G", "MG", "UG"] as const
const basesNutricionais = ["CRU", "COZIDO", "PRONTO"] as const

const valorImportado = z.union([
  z.number().finite(),
  z.string().trim().min(1),
  z.null(),
])

const nutrienteImportado = z
  .object({
    chave: z.string().trim().min(1),
    valor: valorImportado,
    estado: z.enum(estadosNutricionais),
    unidade: z.enum(unidadesNutricionais),
    marcadorFonte: z.string().trim().min(1).optional(),
  })
  .superRefine((nutriente, contexto) => {
    if (nutriente.estado === "CONHECIDO" && nutriente.valor === null) {
      contexto.addIssue({ code: "custom", path: ["valor"], message: "Valor conhecido precisa ser informado." })
    }

    if (nutriente.estado !== "CONHECIDO" && nutriente.valor !== null) {
      contexto.addIssue({
        code: "custom",
        path: ["valor"],
        message: "Valor traço ou desconhecido deve permanecer nulo.",
      })
    }

    if (nutriente.valor !== null) {
      try {
        if (new Decimal(nutriente.valor).isNegative()) {
          contexto.addIssue({ code: "custom", path: ["valor"], message: "Valor nutricional não pode ser negativo." })
        }
      } catch {
        contexto.addIssue({ code: "custom", path: ["valor"], message: "Informe um valor nutricional válido." })
      }
    }
  })

const fonteNutricionalImportada = z.object({
  codigo: z.string().trim().min(1),
  nome: z.string().trim().min(1),
  versao: z.string().trim().min(1),
  url: z.url(),
  checksum: z.string().trim().min(1),
  termosVerificados: z.boolean(),
  termosVerificadosEm: z.string().datetime({ offset: true }).nullable(),
  atribuicao: z.string().trim().min(1),
})

const alimentoReferenciaImportado = z.object({
  codigoFonte: z.string().trim().min(1),
  nome: z.string().trim().min(1),
  categoria: z.string().trim().min(1).optional(),
  baseNutricional: z.enum(basesNutricionais),
  nutrientes: z.array(nutrienteImportado).min(1),
})

export const importacaoNutricionalSchema = z
  .object({
    fonte: fonteNutricionalImportada,
    alimentos: z.array(alimentoReferenciaImportado).min(1),
  })
  .superRefine((lote, contexto) => {
    const codigos = new Set<string>()
    for (const [indice, alimento] of lote.alimentos.entries()) {
      if (codigos.has(alimento.codigoFonte)) {
        contexto.addIssue({
          code: "custom",
          path: ["alimentos", indice, "codigoFonte"],
          message: "O código da fonte aparece mais de uma vez no lote.",
        })
      }
      codigos.add(alimento.codigoFonte)
    }
  })

export type ImportacaoNutricional = z.infer<typeof importacaoNutricionalSchema>

export type DryRunImportacaoNutricional = ImportacaoNutricional & {
  modo: "DRY_RUN"
}

const normalizarValor = (valor: number | string | null) => (valor === null ? null : new Decimal(valor).toFixed(3))

/**
 * Valida e normaliza um lote sem abrir conexão ou executar escrita.
 * RF-105: a importação real só pode consumir o resultado depois do gate de licença.
 */
export const prepararImportacaoNutricional = (
  entrada: unknown,
  opcoes: { checksumCalculado?: string } = {},
): DryRunImportacaoNutricional => {
  const importacao = importacaoNutricionalSchema.parse(entrada)

  if (!importacao.fonte.termosVerificados || !importacao.fonte.termosVerificadosEm) {
    throw new Error("A fonte nutricional não tem termos de uso verificados.")
  }
  if (opcoes.checksumCalculado && opcoes.checksumCalculado !== importacao.fonte.checksum) {
    throw new Error("O checksum da fonte nutricional não confere.")
  }

  const alimentos = [...importacao.alimentos]
    .sort((a, b) => a.codigoFonte.localeCompare(b.codigoFonte))
    .map((alimento) => ({
      ...alimento,
      nutrientes: [...alimento.nutrientes]
        .sort((a, b) => a.chave.localeCompare(b.chave))
        .map((nutriente) => ({ ...nutriente, valor: normalizarValor(nutriente.valor) })),
    }))

  return { modo: "DRY_RUN", fonte: { ...importacao.fonte }, alimentos }
}
