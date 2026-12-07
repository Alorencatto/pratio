import type { Modulo } from "@/lib/generated/prisma/enums"

export const DIAS_DE_TRIAL = 14

export interface PlanoSaasSeed {
  codigo: string
  nome: string
  /** Valor em centavos. Preço aprovado para a Fase 1b (seção 13, D3). */
  precoMensalCentavos: number
  /** `null` = ilimitado. */
  limitePedidosMes: number | null
  limiteProdutos: number | null
  limiteMembros: number | null
  /** Créditos do assistente por mês civil; `null` = ilimitado (#180). */
  limiteCreditosAssistenteMes: number | null
  modulosIncluidos: Modulo[]
}

/** Planos da seção 13. O Pro permanece não comercializado até os módulos F2 estarem completos. */
export const PLANOS_SAAS: readonly PlanoSaasSeed[] = [
  {
    codigo: "gratis",
    nome: "Grátis",
    precoMensalCentavos: 0,
    limitePedidosMes: 30,
    limiteProdutos: 15,
    limiteMembros: 1,
    limiteCreditosAssistenteMes: 50,
    modulosIncluidos: [],
  },
  {
    codigo: "essencial",
    nome: "Essencial",
    precoMensalCentavos: 3990,
    limitePedidosMes: 300,
    limiteProdutos: null,
    limiteMembros: 1,
    limiteCreditosAssistenteMes: 300,
    modulosIncluidos: ["ENTREGAS", "FINANCEIRO"],
  },
  {
    codigo: "pro",
    nome: "Pro",
    precoMensalCentavos: 9900,
    limitePedidosMes: null,
    limiteProdutos: null,
    limiteMembros: 5,
    limiteCreditosAssistenteMes: 1500,
    modulosIncluidos: ["NUTRICAO", "ENTREGAS", "ASSINATURAS", "ESTOQUE", "FINANCEIRO"],
  },
]
