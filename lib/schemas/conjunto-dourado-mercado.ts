import { z } from "zod"

const unidadeBaseSchema = z.enum(["G", "ML", "UN"])
const mercadoSchema = z.enum(["PAGUE_MENOS", "SAO_VICENTE", "TENDA"])

export const conjuntoDouradoMercadoSchema = z.object({
  versao: z.number().int().positive(),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  descricao: z.string().min(1),
  baseline: z.object({
    medidoEm: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    descricao: z.string().min(1),
    sugestaoPrecisao: z.number().min(0).max(1),
    sugestaoTotal: z.number().int().nonnegative(),
    sugestaoRelevantes: z.number().int().nonnegative(),
    tamanhoAcertos: z.number().int().nonnegative(),
    tamanhoTotal: z.number().int().nonnegative(),
    paginaAcertos: z.number().int().nonnegative(),
    paginaTotal: z.number().int().nonnegative(),
    falhasDetectadas: z.number().int().nonnegative(),
    falhasTotal: z.number().int().nonnegative(),
  }),
  sugestoes: z.array(
    z.object({
      insumo: z.string().min(1),
      candidatos: z
        .array(
          z.object({
            id: z.string().min(1),
            nome: z.string().min(1),
            mercado: mercadoSchema,
            relevante: z.boolean(),
          }),
        )
        .min(1),
    }),
  ),
  tamanhos: z.array(
    z.object({
      id: z.string().min(1),
      nome: z.string().min(1),
      quantidadeBase: z.number().positive(),
      unidadeBase: unidadeBaseSchema,
    }),
  ),
  paginas: z.array(
    z.object({
      id: z.string().min(1),
      mercado: mercadoSchema,
      nome: z.string().min(1),
      url: z.string().url(),
      precoCentavos: z.number().int().positive(),
      unidadeInsumo: unidadeBaseSchema,
      html: z.string(),
      tamanhoTexto: z.string().min(1).nullable(),
      quantidadeBase: z.number().positive().nullable(),
      comparavel: z.boolean(),
      precoPorUnidadeBaseCentavos: z.number().nonnegative().nullable(),
    }),
  ),
  falhas: z.array(
    z.object({
      id: z.string().min(1),
      mercado: mercadoSchema,
      url: z.string().url(),
      html: z.string(),
      erroEsperado: z.string().min(1),
    }),
  ),
  iaAoVivo: z
    .array(
      z.object({
        id: z.string().min(1),
        mercado: mercadoSchema,
        url: z.string().url(),
        nomeContem: z.string().min(1),
        precoCentavosEsperado: z.number().int().positive(),
        tamanhoEsperado: z
          .object({
            quantidadeBase: z.number().positive(),
            unidadeBase: unidadeBaseSchema,
          })
          .nullable(),
      }),
    )
    .default([]),
})

export type ConjuntoDouradoMercado = z.infer<typeof conjuntoDouradoMercadoSchema>
export type SugestaoDouradaMercado = ConjuntoDouradoMercado["sugestoes"][number]
export type CasoTamanhoDouradoMercado = ConjuntoDouradoMercado["tamanhos"][number]
export type CasoPaginaDouradaMercado = ConjuntoDouradoMercado["paginas"][number]
export type CasoFalhaDouradaMercado = ConjuntoDouradoMercado["falhas"][number]
export type CasoIaAoVivoMercado = ConjuntoDouradoMercado["iaAoVivo"][number]
