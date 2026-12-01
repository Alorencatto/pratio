import { z } from "zod"

import { slugEhValido, SLUGS_RESERVADOS } from "@/lib/domain/slug"

export const esquemaConvitePiloto = z.object({
  nomeNegocio: z.string().trim().min(2, "Informe o nome do negócio.").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || (slugEhValido(v) && !SLUGS_RESERVADOS.has(v)), "Endereço inválido ou reservado.")
    .optional(),
  tipoOperacao: z.enum(["MARMITA_FIT", "MARMITA_TRADICIONAL", "DOCERIA", "OUTRO"]).default("OUTRO"),
  emailDono: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  planoCodigo: z.enum(["gratis", "essencial", "pro"]).default("pro"),
  observacao: z.string().trim().max(300).optional(),
})

export type DadosConvitePiloto = z.infer<typeof esquemaConvitePiloto>

export const esquemaAceitarConvite = z.object({
  token: z.string().trim().min(16, "Convite inválido."),
  nome: z.string().trim().min(2, "Informe seu nome.").max(120),
  senha: z.string().min(8, "A senha precisa ter ao menos 8 caracteres.").max(128),
})

export type DadosAceitarConvite = z.infer<typeof esquemaAceitarConvite>

export const esquemaAlterarStatusTenant = z.object({
  statusTenant: z.enum(["TRIAL", "ATIVO", "SUSPENSO", "CANCELADO"]),
  statusAssinatura: z.enum(["TRIAL", "CORTESIA", "ATIVA", "INADIMPLENTE", "CANCELADA"]).optional(),
  motivo: z.string().trim().max(300).optional(),
})

export type DadosAlterarStatusTenant = z.infer<typeof esquemaAlterarStatusTenant>

export const esquemaCobrancaPiloto = z.object({
  valorCentavos: z.number().int().positive("Informe um valor maior que zero.").max(10_000_000),
  dataPagamento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data no formato AAAA-MM-DD."),
  referencia: z.string().trim().min(3, "Informe a referência do Pix.").max(120),
  observacao: z.string().trim().max(300).optional(),
})

export type DadosCobrancaPiloto = z.infer<typeof esquemaCobrancaPiloto>

export const esquemaIniciarImpersonacao = z.object({
  tenantId: z.string().trim().min(1, "Selecione o negócio."),
  motivo: z.string().trim().min(5, "Informe o motivo do acesso de suporte (mín. 5 caracteres).").max(300),
})

export type DadosIniciarImpersonacao = z.infer<typeof esquemaIniciarImpersonacao>
