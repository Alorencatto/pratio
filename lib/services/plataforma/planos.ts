import type { z } from "zod"

import { conflito, naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import type { esquemaAtualizacaoDePlano } from "@/lib/schemas/plataforma-planos"

type Atualizacao = z.infer<typeof esquemaAtualizacaoDePlano>

export type PlanoSaasLinha = {
  id: string
  codigo: string
  nome: string
  precoMensalCentavos: number
  limitePedidosMes: number | null
  limiteProdutos: number | null
  limiteMembros: number | null
  limiteCreditosAssistenteMes: number | null
  modulosIncluidos: string[]
  ativo: boolean
  negocios: number
}

/** RF-010: catálogo de planos da plataforma (fonte de verdade em runtime = banco). */
export async function listarPlanosSaas(): Promise<PlanoSaasLinha[]> {
  const planos = await prisma.planoSaas.findMany({
    orderBy: { precoMensalCentavos: "asc" },
    include: { _count: { select: { assinaturas: true } } },
  })
  return planos.map((plano) => ({
    id: plano.id,
    codigo: plano.codigo,
    nome: plano.nome,
    precoMensalCentavos: plano.precoMensalCentavos,
    limitePedidosMes: plano.limitePedidosMes,
    limiteProdutos: plano.limiteProdutos,
    limiteMembros: plano.limiteMembros,
    limiteCreditosAssistenteMes: plano.limiteCreditosAssistenteMes,
    modulosIncluidos: plano.modulosIncluidos,
    ativo: plano.ativo,
    negocios: plano._count.assinaturas,
  }))
}

/**
 * Atualiza o catálogo. Sem AuditLog: a tabela exige tenantId e planos são globais
 * (ADR 0086). Trocas de plano por negócio seguem auditadas em AssinaturaSaas.
 */
export async function atualizarPlanoSaas(_userId: string, codigo: string, dados: Atualizacao) {
  const atual = await prisma.planoSaas.findUnique({ where: { codigo } })
  if (!atual) throw naoEncontrado("Plano")
  if (dados.modulosIncluidos) {
    const unicos = new Set(dados.modulosIncluidos)
    if (unicos.size !== dados.modulosIncluidos.length) {
      throw conflito("MODULOS_DUPLICADOS", "Remova módulos duplicados da lista.")
    }
  }
  const atualizado = await prisma.planoSaas.update({
    where: { codigo },
    data: {
      ...(dados.nome !== undefined ? { nome: dados.nome } : {}),
      ...(dados.precoMensalCentavos !== undefined ? { precoMensalCentavos: dados.precoMensalCentavos } : {}),
      ...(dados.limitePedidosMes !== undefined ? { limitePedidosMes: dados.limitePedidosMes } : {}),
      ...(dados.limiteProdutos !== undefined ? { limiteProdutos: dados.limiteProdutos } : {}),
      ...(dados.limiteMembros !== undefined ? { limiteMembros: dados.limiteMembros } : {}),
      ...(dados.limiteCreditosAssistenteMes !== undefined
        ? { limiteCreditosAssistenteMes: dados.limiteCreditosAssistenteMes }
        : {}),
      ...(dados.modulosIncluidos !== undefined ? { modulosIncluidos: dados.modulosIncluidos } : {}),
      ...(dados.ativo !== undefined ? { ativo: dados.ativo } : {}),
    },
  })
  return {
    id: atualizado.id,
    codigo: atualizado.codigo,
    nome: atualizado.nome,
    precoMensalCentavos: atualizado.precoMensalCentavos,
    limitePedidosMes: atualizado.limitePedidosMes,
    limiteProdutos: atualizado.limiteProdutos,
    limiteMembros: atualizado.limiteMembros,
    limiteCreditosAssistenteMes: atualizado.limiteCreditosAssistenteMes,
    modulosIncluidos: atualizado.modulosIncluidos,
    ativo: atualizado.ativo,
  }
}
