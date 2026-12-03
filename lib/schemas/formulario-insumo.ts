import { z } from "zod"

import { esquemaInsumo } from "@/lib/schemas/insumo"
import { esquemaSobrescritaNutricional } from "@/lib/schemas/nutricao"

const medida = z.string().trim().regex(/^\d{1,9}(\.\d{1,3})?$/, "Informe uma medida positiva com até três casas.").nullable()

export const esquemaFornecedorEmbutido = z.object({
  id: z.string().min(1).optional(),
  nome: z.string().trim().min(2).max(100),
  telefone: z.string().trim().max(30).nullable(),
  observacoes: z.string().trim().max(500).nullable(),
  ativo: z.boolean().default(true),
})

export const esquemaAjustesDoInsumo = z.object({
  fornecedorPadraoId: z.string().min(1).nullable(),
  xicaraNaBase: medida,
  colherNaBase: medida,
})

export const esquemaNutricaoDoInsumo = z.object({
  alimentoReferenciaId: z.string().min(1).nullable().optional(),
  nutrientes: esquemaSobrescritaNutricional.shape.nutrientes.optional(),
})

export const esquemaFormularioInsumo = z.object({
  cadastro: esquemaInsumo,
  ajustes: esquemaAjustesDoInsumo,
  fornecedor: esquemaFornecedorEmbutido.optional(),
  nutricao: esquemaNutricaoDoInsumo.optional(),
})

export type DadosFornecedorEmbutido = z.infer<typeof esquemaFornecedorEmbutido>
export type DadosFormularioInsumo = z.infer<typeof esquemaFormularioInsumo>
