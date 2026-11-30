import type { Prisma } from "@/lib/generated/prisma/client"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export type AcaoDeAuditoria = "CRIAR" | "ATUALIZAR" | "EXCLUIR" | "DESCONTO" | "CANCELAR" | (string & {})

interface RegistroDeAuditoria {
  tenantId: string
  userId?: string | null
  entidade: string
  entidadeId: string
  acao: AcaoDeAuditoria
  antes?: Prisma.InputJsonValue
  depois?: Prisma.InputJsonValue
}

/** Ações sensíveis (desconto, cancelamento, preço, status de pagamento) deixam rastro (seção 22.6). */
export async function registrarAuditoria(registro: RegistroDeAuditoria): Promise<void> {
  await prismaDoTenant(registro.tenantId).auditLog.create({
    data: {
      tenantId: registro.tenantId, // exigido pelo tipo; a extension também o impõe
      userId: registro.userId ?? null,
      entidade: registro.entidade,
      entidadeId: registro.entidadeId,
      acao: registro.acao,
      antes: registro.antes,
      depois: registro.depois,
    },
  })
}
