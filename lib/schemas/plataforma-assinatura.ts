import { z } from "zod"

export const esquemaOperacaoDeAssinatura = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("plano"), codigo: z.enum(["gratis", "essencial", "pro"]) }),
  z.object({ acao: z.literal("status"), status: z.enum(["TRIAL", "CORTESIA", "ATIVA", "INADIMPLENTE", "CANCELADA"]) }),
  z.object({ acao: z.literal("pagamento"), valorCentavos: z.number().int().positive(), data: z.string().min(10), referencia: z.string().trim().min(1).max(120) }),
])

export const esquemaFiltrosDeNegocios = z.object({
  busca: z.string().trim().max(80).optional(),
  status: z.enum(["TRIAL", "ATIVO", "SUSPENSO", "CANCELADO"]).optional(),
  statusAssinatura: z.enum(["TRIAL", "CORTESIA", "ATIVA", "INADIMPLENTE", "CANCELADA"]).optional(),
  cursor: z.string().optional(),
  limite: z.coerce.number().int().min(1).max(100).default(100),
})
