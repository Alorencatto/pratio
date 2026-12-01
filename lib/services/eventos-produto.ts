import type { Prisma } from "@/lib/generated/prisma/client"
import type { CanalEventoProduto, NomeEventoProduto } from "@/lib/domain/metricas-produto"
import { logWarn, sanitizarCamposDeLog } from "@/lib/observabilidade/logger"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const ENTIDADE_EVENTO_PRODUTO = "EventoProduto"

export interface EntradaEventoProduto {
  tenantId: string
  evento: NomeEventoProduto
  /** Chave determinística por ação (ex.: `pedido:<id>:criado`) para garantir idempotência. */
  entidadeId: string
  canal: CanalEventoProduto
  userId?: string | null
  /** Somente metadados agregados/técnicos sem PII. */
  metadados?: Record<string, string | number | boolean | null>
}

/**
 * Registra evento de produto (seção 17 / #37) no servidor, de forma idempotente,
 * sem PII e sem bloquear a operação principal em caso de falha.
 */
export async function registrarEventoProduto(entrada: EntradaEventoProduto): Promise<void> {
  try {
    const db = prismaDoTenant(entrada.tenantId)
    const existente = await db.auditLog.findFirst({
      where: {
        entidade: ENTIDADE_EVENTO_PRODUTO,
        entidadeId: entrada.entidadeId,
        acao: entrada.evento,
      },
      select: { id: true },
    })
    if (existente) return

    const metadadosLimpos = entrada.metadados ? sanitizarCamposDeLog(entrada.metadados) : {}
    const payload: Record<string, unknown> = {
      evento: entrada.evento,
      canal: entrada.canal,
      ocorridoEm: new Date().toISOString(),
      ...metadadosLimpos,
    }

    await db.auditLog.create({
      data: {
        tenantId: entrada.tenantId,
        userId: entrada.userId ?? null,
        entidade: ENTIDADE_EVENTO_PRODUTO,
        entidadeId: entrada.entidadeId,
        acao: entrada.evento,
        depois: payload as Prisma.InputJsonValue,
      },
    })
  } catch (erro) {
    logWarn("evento_produto.falha_registro", {
      tenantId: entrada.tenantId,
      evento: entrada.evento,
      erroNome: erro instanceof Error ? erro.name : "desconhecido",
    })
  }
}
