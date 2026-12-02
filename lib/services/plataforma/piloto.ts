import { randomBytes } from "node:crypto"
import type { z } from "zod"

import { hashToken } from "@/lib/auth/tokens"
import { candidatosDeSlug } from "@/lib/domain/slug"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import type { esquemaConviteDoPiloto, esquemaOperacaoDoPiloto } from "@/lib/schemas/piloto"

type Convite = z.infer<typeof esquemaConviteDoPiloto>
type Operacao = z.infer<typeof esquemaOperacaoDoPiloto>

export async function convidarNegocioDoPiloto(userId: string, dados: Convite) {
  const token = randomBytes(32).toString("base64url")
  const expiraEm = new Date(Date.now() + 7 * 86400000)
  for (const slug of candidatosDeSlug(dados.nomeNegocio)) {
    if (await prisma.tenant.findUnique({ where: { slug }, select: { id: true } })) continue
    try {
      const tenantId = await prisma.$transaction(async (tx) => {
        const plano = await tx.planoSaas.findFirst({ where: { codigo: "pro", ativo: true }, select: { id: true } })
        if (!plano) throw conflito("PLANO_PILOTO_INDISPONIVEL", "O plano de referência do piloto precisa estar cadastrado.")
        const tenant = await tx.tenant.create({
          data: { nome: dados.nomeNegocio, slug, email: dados.email, status: "ATIVO" },
          select: { id: true },
        })
        await tx.configFinanceira.create({ data: { tenantId: tenant.id } })
        await tx.assinaturaSaas.create({ data: { tenantId: tenant.id, planoId: plano.id, status: "CORTESIA" } })
        const convite = await tx.convite.create({
          data: { tenantId: tenant.id, email: dados.email, papel: "DONO", tokenHash: hashToken(token), expiraEm },
          select: { id: true },
        })
        await tx.auditLog.create({ data: {
          tenantId: tenant.id, userId, entidade: "Convite", entidadeId: convite.id, acao: "CONVIDAR_NEGOCIO_PILOTO",
        } })
        return tenant.id
      })
      return { tenantId, caminho: `/convites/${token}`, expiraEm: expiraEm.toISOString() }
    } catch (erro) {
      if (!(typeof erro === "object" && erro !== null && "code" in erro && erro.code === "P2002")) throw erro
    }
  }
  throw conflito("SLUG_OCUPADO", "Não foi possível reservar um endereço para este negócio.")
}

export async function operarNegocioDoPiloto(userId: string, tenantId: string, operacao: Operacao) {
  return prisma.$transaction(async (tx) => {
    // Serializa pagamentos repetidos e alterações concorrentes do mesmo negócio.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`piloto:${tenantId}`}))`
    const tenant = await tx.tenant.findFirst({
      where: { id: tenantId, assinatura: { status: "CORTESIA" } }, select: { status: true },
    })
    if (!tenant) throw naoEncontrado("Negócio do piloto")
    if (operacao.acao === "status") {
      if (tenant.status === operacao.status) return { ok: true }
      await tx.tenant.update({ where: { id: tenantId }, data: { status: operacao.status } })
      await tx.auditLog.create({ data: {
        tenantId, userId, entidade: "Tenant", entidadeId: tenantId, acao: "ALTERAR_STATUS_PILOTO",
        antes: { status: tenant.status }, depois: { status: operacao.status },
      } })
      return { ok: true }
    }
    const anterior = await tx.auditLog.findFirst({
      where: { tenantId, acao: "REGISTRAR_PIX_PILOTO", depois: { path: ["referencia"], equals: operacao.referencia } },
      select: { id: true },
    })
    if (anterior) throw conflito("PIX_PILOTO_JA_REGISTRADO", "Esta referência já foi registrada para o negócio.")
    await tx.auditLog.create({ data: {
      tenantId, userId, entidade: "Tenant", entidadeId: tenantId, acao: "REGISTRAR_PIX_PILOTO",
      depois: { valorCentavos: operacao.valorCentavos, data: operacao.data, referencia: operacao.referencia },
    } })
    return { ok: true }
  })
}

/** RF-010. Projeta somente os campos operacionais dos lançamentos do negócio selecionado. */
export async function listarPixDoPiloto(tenantId: string) {
  const tenant = await prisma.tenant.findFirst({
    where: { id: tenantId, assinatura: { status: "CORTESIA" } },
    select: { id: true },
  })
  if (!tenant) throw naoEncontrado("Negócio do piloto")
  const registros = await prisma.auditLog.findMany({
    where: { tenantId, entidade: "Tenant", entidadeId: tenantId, acao: "REGISTRAR_PIX_PILOTO" },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 50,
    select: { id: true, depois: true },
  })
  return registros.flatMap(({ id, depois }) => {
    if (!depois || typeof depois !== "object" || Array.isArray(depois)) return []
    const { data, valorCentavos, referencia } = depois
    if (typeof data !== "string" || typeof referencia !== "string" || typeof valorCentavos !== "number") return []
    return [{ id, data, referencia, valorCentavos }]
  })
}
