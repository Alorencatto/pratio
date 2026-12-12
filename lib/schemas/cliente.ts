import { z } from "zod"

import { ehUfValida, normalizarCep, normalizarDocumento } from "@/lib/domain/cliente"
import { normalizarTelefoneBR } from "@/lib/domain/telefone"

const textoOpcional = (max: number, mensagem?: string) =>
  z
    .string()
    .trim()
    .max(max, mensagem)
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))

const cepOpcional = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((valor, ctx) => {
    if (!valor) return null
    const normalizado = normalizarCep(valor)
    if (!normalizado) {
      ctx.addIssue({ code: "custom", message: "Informe um CEP válido com 8 dígitos." })
      return z.NEVER
    }
    return normalizado
  })

const documentoOpcional = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((valor, ctx) => {
    if (!valor) return null
    const normalizado = normalizarDocumento(valor)
    if (!normalizado) {
      ctx.addIssue({ code: "custom", message: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido." })
      return z.NEVER
    }
    return normalizado
  })

const emailOpcional = z
  .string()
  .trim()
  .max(120, "O e-mail pode ter no máximo 120 caracteres.")
  .nullable()
  .optional()
  .transform((valor, ctx) => {
    if (!valor) return null
    const resultado = z.string().email("Informe um e-mail válido.").safeParse(valor.toLowerCase())
    if (!resultado.success) {
      ctx.addIssue({ code: "custom", message: "Informe um e-mail válido." })
      return z.NEVER
    }
    return resultado.data
  })

export const esquemaEnderecoCliente = z.object({
  id: z.string().min(1).optional(),
  apelido: textoOpcional(40, "O apelido pode ter no máximo 40 caracteres."),
  cep: cepOpcional,
  logradouro: z.string().trim().min(2, "Informe o logradouro.").max(120, "O logradouro pode ter no máximo 120 caracteres."),
  numero: textoOpcional(20, "O número pode ter no máximo 20 caracteres."),
  complemento: textoOpcional(80, "O complemento pode ter no máximo 80 caracteres."),
  bairro: z.string().trim().min(2, "Informe o bairro.").max(80, "O bairro pode ter no máximo 80 caracteres."),
  cidade: z.string().trim().min(2, "Informe a cidade.").max(80, "A cidade pode ter no máximo 80 caracteres."),
  uf: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine(ehUfValida, "Informe uma UF brasileira válida (ex.: SP, RJ)."),
  referencia: textoOpcional(120, "A referência pode ter no máximo 120 caracteres."),
  padrao: z.boolean().default(false),
})

const listaEnderecos = z
  .array(esquemaEnderecoCliente)
  .max(20, "Um cliente pode ter no máximo 20 endereços.")
  .superRefine((enderecos, ctx) => {
    const padroes = enderecos.filter((e) => e.padrao)
    if (padroes.length > 1) {
      ctx.addIssue({
        code: "custom",
        message: "Escolha apenas um endereço padrão por cliente.",
      })
    }
  })

const tagsCliente = z
  .array(z.string().trim().min(1, "A tag não pode ficar vazia.").max(30, "Cada tag pode ter no máximo 30 caracteres."))
  .max(10, "Informe no máximo 10 tags.")
  .transform((lista) => [...new Set(lista)])

const camposComunsCliente = {
  nome: z.string().trim().min(2, "Informe o nome do cliente.").max(80, "O nome pode ter no máximo 80 caracteres."),
  telefone: z
    .string()
    .trim()
    .min(1, "Informe um telefone com DDD.")
    .transform((t, ctx) => {
      const telefone = normalizarTelefoneBR(t)
      if (!telefone) {
        ctx.addIssue({ code: "custom", message: "Informe um telefone com DDD." })
        return z.NEVER
      }
      return telefone
    }),
  email: emailOpcional,
  documento: documentoOpcional,
  observacoes: textoOpcional(1000, "As observações podem ter no máximo 1000 caracteres."),
  origem: z.enum(["VITRINE", "MANUAL", "WHATSAPP", "INDICACAO", "IFOOD"]).default("MANUAL"),
  tags: tagsCliente.default([]),
  consentimentoLgpd: z.boolean().optional(),
  aceitaMarketing: z.boolean().default(false),
  enderecos: listaEnderecos.optional(),
}

export const esquemaCliente = z.object(camposComunsCliente)

export const esquemaAtualizarCliente = z.object({
  ...camposComunsCliente,
  origem: z.enum(["VITRINE", "MANUAL", "WHATSAPP", "INDICACAO", "IFOOD"]).optional(),
  tags: tagsCliente.optional(),
  aceitaMarketing: z.boolean().optional(),
  ativo: z.boolean().optional(),
})

export const esquemaFiltrosClientes = z.object({
  busca: z.string().trim().max(80).optional(),
  ativo: z.enum(["true", "false", "todos"]).default("true"),
  origem: z.enum(["VITRINE", "MANUAL", "WHATSAPP", "INDICACAO", "IFOOD"]).optional(),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(200).default(50),
})

export const esquemaFiltrosPedidosCliente = z.object({
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(100).default(20),
})

export type DadosEnderecoCliente = z.infer<typeof esquemaEnderecoCliente>
export type DadosCliente = z.infer<typeof esquemaCliente>
export type DadosAtualizarCliente = z.infer<typeof esquemaAtualizarCliente>
export type FiltrosClientes = z.infer<typeof esquemaFiltrosClientes>
export type FiltrosPedidosCliente = z.infer<typeof esquemaFiltrosPedidosCliente>
