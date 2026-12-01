import type { ContextoSessao } from "@/lib/auth/contexto"
import { assinarImpersonacao } from "@/lib/auth/tokens"
import { naoEncontrado } from "@/lib/http/erros"
import { logInfo } from "@/lib/observabilidade/logger"
import { prisma } from "@/lib/prisma"

/** Inicia impersonação auditada (30 min, motivo obrigatório, trilha imutável, #27). */
export async function iniciarImpersonacaoSuporte(
  tenantId: string,
  motivo: string,
  ator: ContextoSessao,
) {
  const tenant = await prisma.tenant.findFirst({
    where: { id: tenantId, status: { not: "CANCELADO" } },
    select: { id: true, nome: true },
  })
  if (!tenant) throw naoEncontrado("Negócio")

  const { token, expiraEm } = await assinarImpersonacao({
    sub: ator.userId,
    sid: ator.sessaoId,
    tid: tenant.id,
    nomeTenant: tenant.nome,
    motivo,
  })

  await prisma.auditLog.create({
    data: {
      tenantId: tenant.id,
      userId: ator.userId,
      entidade: "Suporte",
      entidadeId: tenant.id,
      acao: "IMPERSONACAO_INICIAR",
      depois: { motivo, sessaoId: ator.sessaoId, expiraEm },
    },
  })
  logInfo("backoffice.impersonacao_iniciada", { tenantId: tenant.id })
  return { token, expiraEm, tenant }
}

/** Encerra impersonação e grava trilha de encerramento (#27). */
export async function encerrarImpersonacaoSuporte(ator: ContextoSessao): Promise<void> {
  if (!ator.impersonacao) return
  await prisma.auditLog.create({
    data: {
      tenantId: ator.impersonacao.tenantId,
      userId: ator.impersonacao.atorOriginalId,
      entidade: "Suporte",
      entidadeId: ator.impersonacao.tenantId,
      acao: "IMPERSONACAO_ENCERRAR",
      depois: { sessaoId: ator.sessaoId },
    },
  })
  logInfo("backoffice.impersonacao_encerrada", { tenantId: ator.impersonacao.tenantId })
}
