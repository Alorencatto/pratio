import { z } from "zod"
import { MARGEM_ALVO_MAXIMA } from "@/lib/domain/preco"
export const esquemaConfigFinanceira = z.object({
  margemPadraoPercent: z.number().min(0, "A margem padrão não pode ser negativa.").lt(100, "A margem precisa ser menor que 100%.").max(MARGEM_ALVO_MAXIMA, `A margem padrão pode ser de no máximo ${MARGEM_ALVO_MAXIMA}%.`),
  taxaPixPercent: z.number().min(0, "A taxa Pix não pode ser negativa.").max(99.99),
  taxaCartaoPercent: z.number().min(0, "A taxa de cartão não pode ser negativa.").max(99.99),
  impostoPercent: z.number().min(0, "O imposto não pode ser negativo.").max(99.99),
  custoHoraMaoDeObraCentavos: z.number().int().min(0, "O custo por hora não pode ser negativo."),
  volumeMensalEstimado: z.number().int().min(1, "Informe um volume mensal maior que zero."),
  arredondamentoPreco: z.enum(["NENHUM", "PROXIMO_0_50", "PROXIMO_1_00", "TERMINA_90"]),
  limiteDescontoPercent: z.number().min(0).max(100).optional(),
  limiteAlertaInflacaoPercent: z.number().min(0).max(100).optional(),
  janelaRendimentoLotes: z.number().int().min(1).max(30).optional(),
  limiteAlertaRendimentoPercent: z.number().min(0).max(100).optional(),
}).refine((v) => v.margemPadraoPercent + Math.max(v.taxaPixPercent, v.taxaCartaoPercent) + v.impostoPercent < 100, { message: "A soma da margem, da maior taxa de pagamento e do imposto precisa ser menor que 100%.", path: ["margemPadraoPercent"] })
export type DadosConfigFinanceira = z.infer<typeof esquemaConfigFinanceira>
