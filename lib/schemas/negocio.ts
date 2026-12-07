import { z } from "zod"

import { corDeMarcaAceitavel, normalizarHex } from "@/lib/domain/cor"
import { slugEhValido } from "@/lib/domain/slug"
import { normalizarChavePix } from "@/lib/domain/pix"
import { normalizarTelefoneBR } from "@/lib/domain/telefone"
import { esquemaTermosDaMarca } from "@/lib/domain/termos-de-marca"

const TEXTO_OPCIONAL_EMAIL = z
  .string()
  .trim()
  .max(120, "O e-mail pode ter no máximo 120 caracteres.")
  .refine((v) => v === "" || z.email().safeParse(v).success, "Informe um e-mail válido.")

const TELEFONE_OPCIONAL = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === "" || normalizarTelefoneBR(v) !== null, "Informe um telefone com DDD, como (11) 99999-0001.")

const TIPO_DE_OPERACAO = z.enum(["MARMITA_FIT", "MARMITA_TRADICIONAL", "DOCERIA", "OUTRO"], {
  error: "Escolha o tipo de operação.",
})

/** Onboarding (RF-003): nome, endereço (slug) e tipo de operação. A unicidade do slug é checada no service. */
export const esquemaOnboarding = z.object({
  nomeNegocio: z
    .string({ error: "Informe o nome do negócio." })
    .trim()
    .min(2, "Informe o nome do negócio.")
    .max(80, "O nome pode ter no máximo 80 caracteres."),
  slug: z
    .string({ error: "Informe o endereço do negócio." })
    .trim()
    .toLowerCase()
    .refine(slugEhValido, "Use de 3 a 40 letras minúsculas, números e hífens. Nomes reservados do sistema não podem ser usados."),
  tipoOperacao: TIPO_DE_OPERACAO,
})

/** Configurações do negócio (RF-005). O logo usa endpoint multipart separado. */
export const esquemaConfiguracaoDoNegocio = z
  .object({
    documento: z.string().trim().refine((valor) => { const resultado = normalizarChavePix(valor); return valor === "" || resultado?.tipo === "CPF" || resultado?.tipo === "CNPJ" }, "Informe um CPF ou CNPJ válido.").optional(),
    descricao: z.string().trim().max(300, "A descrição pode ter no máximo 300 caracteres."),
    email: TEXTO_OPCIONAL_EMAIL,
    telefone: TELEFONE_OPCIONAL,
    whatsapp: TELEFONE_OPCIONAL,
    corPrimaria: z
      .string()
      .trim()
      .refine((v) => normalizarHex(v) !== null, "Use uma cor no formato #RRGGBB.")
      .refine(
        (v) => normalizarHex(v) === null || corDeMarcaAceitavel(v),
        "Essa cor tem pouco contraste com o texto dos botões. Escolha um tom mais escuro ou mais claro.",
      ),
    mostrarPagamentoNaEtiqueta: z.boolean().optional(),
    termos: esquemaTermosDaMarca,
    politicasComerciais: z.string().trim().max(2_000, "As políticas comerciais podem ter no máximo 2.000 caracteres."),
    chavePix: z
      .string()
      .trim()
      .max(77, "A chave Pix pode ter no máximo 77 caracteres.")
      .refine(
        (v) => v === "" || normalizarChavePix(v) !== null,
        "Informe uma chave Pix válida: CPF, CNPJ, e-mail, telefone com DDD ou chave aleatória.",
      ),
    sinalPadraoPercentual: z.string().regex(/^(100|[0-9]{1,2})$/, "Informe um percentual inteiro de 0 a 100.").optional(),
    pixNomeRecebedor: z.string().trim().max(25, "O nome do recebedor pode ter no máximo 25 caracteres (limite do Pix)."),
    pixCidadeRecebedor: z.string().trim().max(15, "A cidade pode ter no máximo 15 caracteres (limite do Pix)."),
    horarioCorte: z
      .string()
      .trim()
      .refine((v) => v === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(v), "Use o formato 18:00."),
    antecedenciaMinimaHoras: z
      .number({ error: "Informe um número de horas." })
      .int("Use horas inteiras.")
      .min(0, "A antecedência não pode ser negativa.")
      .max(720, "A antecedência pode ser de no máximo 720 horas (30 dias)."),
    aceitaRetirada: z.boolean(),
    aceitaEntrega: z.boolean(),
    taxaEntregaPadraoCentavos: z
      .number({ error: "Informe o valor da taxa." })
      .int()
      .min(0, "A taxa não pode ser negativa.")
      .max(100_000, "A taxa pode ser de no máximo R$ 1.000,00."),
    pedidoMinimoCentavos: z
      .number({ error: "Informe o pedido mínimo." })
      .int()
      .min(0, "O pedido mínimo não pode ser negativo.")
      .max(10_000_000, "O pedido mínimo pode ser de no máximo R$ 100.000,00."),
  })
  .refine((d) => d.aceitaRetirada || d.aceitaEntrega, {
    message: "Escolha pelo menos uma forma de receber: retirada ou entrega.",
    path: ["aceitaRetirada"],
  })

/** Ligar e desligar módulos (RF-004). O CORE não aparece: ele é sempre ativo. */
export const esquemaModulos = z.object({
  NUTRICAO: z.boolean(),
  ENTREGAS: z.boolean(),
  ASSINATURAS: z.boolean(),
  ESTOQUE: z.boolean(),
  FINANCEIRO: z.boolean(),
})

/** Formulário da tela de configurações: configuração e módulos no mesmo envio (o resolver não descarta `modulos`). */
export const esquemaFormularioConfiguracao = esquemaConfiguracaoDoNegocio.and(z.object({ modulos: esquemaModulos }))

export type DadosOnboarding = z.infer<typeof esquemaOnboarding>
export type DadosConfiguracaoDoNegocio = z.infer<typeof esquemaConfiguracaoDoNegocio>
export type DadosModulos = z.infer<typeof esquemaModulos>
export type DadosFormularioConfiguracao = z.infer<typeof esquemaFormularioConfiguracao>
