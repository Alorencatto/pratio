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

const itemDePrevia = z.object({
  insumoId: z.string().min(1).nullable().optional(),
  receitaId: z.string().min(1).nullable().optional(),
  subReceitaId: z.string().min(1).nullable().optional(),
  quantidade: z.number().positive(),
  unidade: z.enum(["G", "KG", "ML", "L", "UN"]),
}).strict()

export const esquemaPreviaNutricional = z.object({
  tipo: z.enum(["receita", "produto"]),
  id: z.string().min(1).optional(),
  itens: z.array(itemDePrevia).max(40),
  rendimentoQtde: z.number().positive().optional(),
  rendimentoUnidade: z.enum(["G", "KG", "ML", "L", "UN"]).optional(),
  porcoes: z.number().positive().optional(),
  pesoLiquidoG: z.number().positive().nullable().optional(),
}).strict()

export type DadosPreviaNutricional = z.infer<typeof esquemaPreviaNutricional>
