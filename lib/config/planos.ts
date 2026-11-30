import type { Modulo } from "@/lib/generated/prisma/enums"

export interface PlanoSaasSeed {
  codigo: string
  nome: string
  /** Valor em centavos. HIPÓTESE (seção 13, D3): validar com produtores reais na Fase 0. */
  precoMensalCentavos: number
  /** `null` = ilimitado. */
  limitePedidosMes: number | null
  limiteProdutos: number | null
  limiteMembros: number | null
  modulosIncluidos: Modulo[]
}

/** Planos da seção 13. Valores de preço são hipóteses (limite superior da faixa). */
export const PLANOS_SAAS: readonly PlanoSaasSeed[] = [
  {
    codigo: "gratis",
    nome: "Grátis",
    precoMensalCentavos: 0,
    limitePedidosMes: 30,
    limiteProdutos: 15,
    limiteMembros: 1,
    modulosIncluidos: [],
  },
  {
    codigo: "essencial",
    nome: "Essencial",
    precoMensalCentavos: 4900,
    limitePedidosMes: 300,
    limiteProdutos: null,
    limiteMembros: 1,
    modulosIncluidos: ["ENTREGAS", "FINANCEIRO"],
  },
  {
    codigo: "pro",
    nome: "Pro",
    precoMensalCentavos: 9900,
    limitePedidosMes: null,
    limiteProdutos: null,
    limiteMembros: 5,
    modulosIncluidos: ["NUTRICAO", "ENTREGAS", "ASSINATURAS", "ESTOQUE", "FINANCEIRO"],
  },
]
