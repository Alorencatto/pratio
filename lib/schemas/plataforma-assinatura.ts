import { z } from "zod"

const codigoPlanoAdmin = z.enum(["gratis", "essencial", "pro"])
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data no formato AAAA-MM-DD.")
const limiteOverride = z.number().int().positive().nullable()

export const esquemaOperacaoDeAssinatura = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("plano"), codigo: codigoPlanoAdmin }),
  z.object({ acao: z.literal("status"), status: z.enum(["CORTESIA", "ATIVA", "INADIMPLENTE", "CANCELADA"]) }),
  z.object({
    acao: z.literal("pagamento"),
    valorCentavos: z.number().int().positive(),
    data: z.string().min(10),
    referencia: z.string().trim().min(1).max(120),
  }),
  z.object({
    acao: z.literal("trial"),
    operacao: z.enum(["estender", "encerrar"]),
    trialAteEm: dataIso.optional(),
  }).superRefine((valor, ctx) => {
    if (valor.operacao === "estender" && !valor.trialAteEm) {
      ctx.addIssue({ code: "custom", message: "Informe a nova data do trial.", path: ["trialAteEm"] })
    }
  }),
  z.object({ acao: z.literal("proximaCobranca"), proximaCobrancaEm: dataIso.nullable() }),
  z.object({
    acao: z.literal("limites"),
    limitePedidosMesOverride: limiteOverride.optional(),
    limiteProdutosOverride: limiteOverride.optional(),
    limiteMembrosOverride: limiteOverride.optional(),
  }),
  z.object({ acao: z.literal("aplicarModulosDoPlano") }),
])

export const esquemaFiltrosDeNegocios = z.object({
  busca: z.string().trim().max(80).optional(),
  status: z.enum(["TRIAL", "ATIVO", "SUSPENSO", "CANCELADO"]).optional(),
  statusAssinatura: z.enum(["TRIAL", "CORTESIA", "ATIVA", "INADIMPLENTE", "CANCELADA"]).optional(),
  cursor: z.string().optional(),
  limite: z.coerce.number().int().min(1).max(100).default(100),
})

export const esquemaEdicaoDePlano = z.object({
  nome: z.string().trim().min(1).max(80).optional(),
  precoMensalCentavos: z.number().int().min(0).optional(),
  limitePedidosMes: z.number().int().positive().nullable().optional(),
  limiteProdutos: z.number().int().positive().nullable().optional(),
  limiteMembros: z.number().int().positive().nullable().optional(),
  limiteCreditosAssistenteMes: z.number().int().positive().nullable().optional(),
  modulosIncluidos: z.array(z.enum(["NUTRICAO", "ENTREGAS", "ASSINATURAS", "ESTOQUE", "FINANCEIRO"])).optional(),
  ativo: z.boolean().optional(),
})

export const esquemaAuditoriaDoNegocio = z.object({
  cursor: z.string().optional(),
  limite: z.coerce.number().int().min(1).max(50).default(30),
})

export const esquemaConsumoCreditosDoNegocio = z.object({
  cursor: z.string().optional(),
  limite: z.coerce.number().int().min(1).max(50).default(30),
})
