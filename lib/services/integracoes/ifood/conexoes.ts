import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "@/lib/services/auditoria"

/** Merchants com conexão ativa (polling de reserva; sem escopo de tenant). */
export async function listarMerchantsIfoodAtivos() {
  const conexoes = await prisma.conexaoCanalVenda.findMany({
    where: { canal: "IFOOD", status: "ATIVA" },
    select: { merchantIdExterno: true },
  })
  return [...new Set(conexoes.map((c) => c.merchantIdExterno))]
}

export async function obterStatusConexaoIfood(tenantId: string) {
  const conexao = await prismaDoTenant(tenantId).conexaoCanalVenda.findFirst({
    where: { canal: "IFOOD" },
    orderBy: { vinculadaEm: "desc" },
  })
  const pendentes = await prismaDoTenant(tenantId).mapeamentoItemExterno.count({
    where: { canal: "IFOOD", produtoId: null },
  })
  return {
    conexao: conexao
      ? {
          id: conexao.id,
          merchantIdExterno: conexao.merchantIdExterno,
          nomeLoja: conexao.nomeLoja,
          status: conexao.status,
          vinculadaEm: conexao.vinculadaEm.toISOString(),
          ultimoEventoEm: conexao.ultimoEventoEm?.toISOString() ?? null,
          revogadaEm: conexao.revogadaEm?.toISOString() ?? null,
        }
      : null,
    itensSemMapeamento: pendentes,
  }
}

export async function revogarConexaoIfood(tenantId: string, userId: string) {
  const db = prismaDoTenant(tenantId)
  const conexao = await db.conexaoCanalVenda.findFirst({
    where: { canal: "IFOOD", status: { in: ["ATIVA", "PAUSADA"] } },
  })
  if (!conexao) throw naoEncontrado("Conexão iFood")
  const atualizada = await db.conexaoCanalVenda.update({
    where: { id: conexao.id },
    data: { status: "REVOGADA", revogadaEm: new Date() },
  })
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "ConexaoCanalVenda",
    entidadeId: conexao.id,
    acao: "REVOGAR",
    depois: { status: "REVOGADA" },
  })
  return atualizada
}

/** Piloto: superAdmin vincula merchantId → tenant. */
export async function vincularMerchantIfood(entrada: {
  tenantId: string
  merchantIdExterno: string
  nomeLoja?: string
  vinculadaPorId: string
}) {
  const tenant = await prisma.tenant.findUnique({ where: { id: entrada.tenantId }, select: { id: true } })
  if (!tenant) throw naoEncontrado("Negócio")

  const existente = await prisma.conexaoCanalVenda.findUnique({
    where: {
      canal_merchantIdExterno: { canal: "IFOOD", merchantIdExterno: entrada.merchantIdExterno },
    },
  })
  if (existente && existente.tenantId !== entrada.tenantId && existente.status !== "REVOGADA") {
    throw new ErroDeNegocio(409, "MERCHANT_JA_VINCULADO", "Este merchantId já está vinculado a outro negócio.")
  }

  const conexao = existente
    ? await prisma.conexaoCanalVenda.update({
        where: { id: existente.id },
        data: {
          tenantId: entrada.tenantId,
          nomeLoja: entrada.nomeLoja ?? existente.nomeLoja,
          status: "ATIVA",
          vinculadaPorId: entrada.vinculadaPorId,
          vinculadaEm: new Date(),
          revogadaEm: null,
        },
      })
    : await prisma.conexaoCanalVenda.create({
        data: {
          tenantId: entrada.tenantId,
          canal: "IFOOD",
          merchantIdExterno: entrada.merchantIdExterno,
          nomeLoja: entrada.nomeLoja,
          status: "ATIVA",
          vinculadaPorId: entrada.vinculadaPorId,
        },
      })

  await registrarAuditoria({
    tenantId: entrada.tenantId,
    userId: entrada.vinculadaPorId,
    entidade: "ConexaoCanalVenda",
    entidadeId: conexao.id,
    acao: "VINCULAR",
    depois: { merchantIdExterno: entrada.merchantIdExterno },
  })
  return conexao
}
