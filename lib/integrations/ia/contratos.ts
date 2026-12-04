import { z } from "zod";

export const FuncionalidadeIASchema = z.enum([
  "IMPORTACAO_INSUMOS",
  "OCR_ROTULO",
  "IMPORTACAO_NOTA",
]);

export type FuncionalidadeIA = z.infer<typeof FuncionalidadeIASchema>;

export const MetadadosUsoIASchema = z.object({
  provedor: z.string().min(1),
  modelo: z.string().min(1),
  tokensEntrada: z.number().int().nonnegative(),
  tokensSaida: z.number().int().nonnegative(),
  custoCentavos: z.number().int().nonnegative(),
  latenciaMs: z.number().int().nonnegative(),
});

export type MetadadosUsoIA = z.infer<typeof MetadadosUsoIASchema>;

export const ItemImportacaoIASchema = z.object({
  nome: z.string().trim().min(1).max(160),
  quantidadeEmbalagem: z.number().positive().nullable(),
  unidade: z.string().trim().min(1).max(32).nullable(),
  precoCentavos: z.number().int().nonnegative().nullable(),
  categoria: z.string().trim().min(1).max(80).nullable(),
  confianca: z.number().min(0).max(1),
});

export type ItemImportacaoIA = z.infer<typeof ItemImportacaoIASchema>;

const ItensImportacaoIASchema = z.array(ItemImportacaoIASchema).max(200);

export const RespostaImportacaoIASchema = z
  .union([
    z.object({ itens: ItensImportacaoIASchema }),
    ItensImportacaoIASchema,
  ])
  .transform((resposta) =>
    Array.isArray(resposta) ? { itens: resposta } : resposta,
  );

export type RespostaImportacaoIA = z.infer<typeof RespostaImportacaoIASchema>;

/**
 * Valores nutricionais extraídos por OCR.
 * Regra de domínio (#96 / #106): valor ausente = null (desconhecido), nunca 0.
 */
export const MacrosOCRSchema = z.object({
  porcaoQuantidade: z.number().positive().nullable(),
  porcaoUnidade: z.string().trim().min(1).max(16).nullable(),
  energiaKcal: z.number().nonnegative().nullable(),
  carboidratosG: z.number().nonnegative().nullable(),
  acucaresTotaisG: z.number().nonnegative().nullable(),
  acucaresAdicionadosG: z.number().nonnegative().nullable(),
  proteinasG: z.number().nonnegative().nullable(),
  gordurasTotaisG: z.number().nonnegative().nullable(),
  gordurasSaturadasG: z.number().nonnegative().nullable(),
  gordurasTransG: z.number().nonnegative().nullable(),
  fibraAlimentarG: z.number().nonnegative().nullable(),
  sodioMg: z.number().nonnegative().nullable(),
});

export type MacrosOCR = z.infer<typeof MacrosOCRSchema>;

export const RespostaOCRIASchema = z.object({
  embalagem: z.object({
    quantidade: z.number().positive(),
    unidade: z.enum(["G", "KG", "ML", "L"]),
  }).nullish(),
  por100g: MacrosOCRSchema,
  porPorcao: MacrosOCRSchema.nullable(),
  confiancaPorCampo: z.record(z.string(), z.number().min(0).max(1)).default({}),
  avisoEstimativa: z.boolean().default(true),
});

export type RespostaOCRIA = z.infer<typeof RespostaOCRIASchema>;

/** Item extraído de uma foto de nota de compra (RF-806). */
export const ItemNotaIASchema = z.object({
  descricao: z.string().trim().min(1).max(160),
  quantidade: z.number().positive().nullable(),
  unidade: z.enum(["G", "KG", "ML", "L", "UN"]).nullable(),
  precoTotalCentavos: z.number().int().positive().max(100_000_000).nullable(),
  embalagemQuantidade: z.number().positive().nullable(),
  embalagemUnidade: z.enum(["G", "KG", "ML", "L", "UN"]).nullable(),
});

export type ItemNotaIA = z.infer<typeof ItemNotaIASchema>;

export const RespostaNotaIASchema = z.object({
  estabelecimento: z.string().trim().min(1).max(160).nullable(),
  data: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  itens: z.array(ItemNotaIASchema).max(50),
});

export type RespostaNotaIA = z.infer<typeof RespostaNotaIASchema>;

export class ErroIA extends Error {
  readonly codigo:
    | "IA_INDISPONIVEL"
    | "IA_TIMEOUT"
    | "IA_RESPOSTA_INVALIDA"
    | "IA_LIMITE_ATINGIDO"
    | "IA_GUARDRAIL";

  constructor(
    codigo: ErroIA["codigo"],
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroIA";
    this.codigo = codigo;
  }
}
