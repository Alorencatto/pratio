import { z } from "zod"

const estados = ["CONHECIDO", "TRACO", "DESCONHECIDO"] as const
const unidades = ["KCAL", "G", "MG", "UG"] as const

const valorNutricional = z.union([z.number().finite().nonnegative(), z.string().trim().min(1), z.null()])

const nutrienteOverride = z
  .object({
    nutrienteId: z.string().min(1),
    valor: valorNutricional,
    estado: z.enum(estados),
    unidade: z.enum(unidades),
    observacao: z.string().trim().max(500).optional(),
  })
  .strict()
  .superRefine((valor, contexto) => {
    if (valor.estado === "CONHECIDO" && valor.valor === null) {
      contexto.addIssue({ code: "custom", path: ["valor"], message: "Valor conhecido precisa ser informado." })
    }
    if (valor.estado !== "CONHECIDO" && valor.valor !== null) {
      contexto.addIssue({ code: "custom", path: ["valor"], message: "Valor traço ou desconhecido deve permanecer nulo." })
    }
  })

export const esquemaVinculoNutricional = z
  .object({
    alimentoReferenciaId: z.string().min(1, "Escolha um alimento de referência."),
  })
  .strict()

export const esquemaSobrescritaNutricional = z
  .object({
    nutrientes: z.array(nutrienteOverride).min(1, "Informe ao menos um nutriente."),
  })
  .strict()

export type DadosVinculoNutricional = z.infer<typeof esquemaVinculoNutricional>
export type DadosSobrescritaNutricional = z.infer<typeof esquemaSobrescritaNutricional>
