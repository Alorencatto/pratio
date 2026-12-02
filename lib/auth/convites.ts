import { hashToken } from "@/lib/auth/tokens"
import { conflito, ErroDeNegocio } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"

const conviteInvalido = () => new ErroDeNegocio(400, "CONVITE_INVALIDO", "Este convite é inválido, expirou ou já foi usado.")

export async function obterConvitePublico(token: string) {
  const convite = await prisma.convite.findUnique({ where: { tokenHash: hashToken(token), tenant: { status: { not: "CANCELADO" } } }, select: { tenantId: true, email: true, papel: true, expiraEm: true, aceitoEm: true, tenant: { select: { nome: true } } } })
  if (!convite || convite.aceitoEm || convite.expiraEm <= new Date()) return null
  return { nomeNegocio: convite.tenant.nome, papel: convite.papel, expiraEm: convite.expiraEm, email: convite.email }
}

export async function aceitarConvite(userId: string, token: string) {
  const convite = await prisma.convite.findUnique({ where: { tokenHash: hashToken(token), tenant: { status: { not: "CANCELADO" } } }, select: { id: true, tenantId: true, email: true, papel: true, expiraEm: true, aceitoEm: true } })
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } })
  if (!convite || convite.aceitoEm || convite.expiraEm <= new Date()) throw conviteInvalido()
  if (!user || user.email !== convite.email) throw conflito("EMAIL_CONVITE_DIVERGENTE", "Entre com o e-mail que recebeu o convite.")

  await prisma.$transaction(async (tx) => {
    const consumido = await tx.convite.updateMany({ where: { id: convite.id, aceitoEm: null, expiraEm: { gt: new Date() }, tenant: { status: { not: "CANCELADO" } } }, data: { aceitoEm: new Date() } })
    if (consumido.count !== 1) throw conviteInvalido()
    await tx.membership.upsert({
      where: { userId_tenantId: { userId, tenantId: convite.tenantId } },
      create: { userId, tenantId: convite.tenantId, papel: convite.papel, ativo: true },
      update: { papel: convite.papel, ativo: true },
    })
    await tx.auditLog.create({ data: { tenantId: convite.tenantId, userId, entidade: "Convite", entidadeId: convite.id, acao: "ACEITAR_CONVITE", depois: { papel: convite.papel, email: user.email, ...(convite.papel === "DONO" ? { eventoProduto: "cadastro", canal: "CONVITE" } : {}) } } })
  })
  return { tenantId: convite.tenantId }
}

