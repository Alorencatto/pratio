import { normalizarHex } from "@/lib/domain/cor"
import { MODULOS_OPCIONAIS } from "@/lib/domain/modulos"
import { normalizarTelefoneBR } from "@/lib/domain/telefone"
import type { DadosConfiguracaoDoNegocio, DadosModulos } from "@/lib/schemas/negocio"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { onboardingConcluido } from "@/lib/services/onboarding"

const CAMPOS_DE_CONFIGURACAO = {
  nome: true,
  slug: true,
  tipoOperacao: true,
  status: true,
  trialAteEm: true,
  descricao: true,
  email: true,
  telefone: true,
  whatsapp: true,
  corPrimaria: true,
  chavePix: true,
  horarioCorte: true,
  antecedenciaMinimaHoras: true,
  aceitaRetirada: true,
  aceitaEntrega: true,
  taxaEntregaPadraoCentavos: true,
  pedidoMinimoCentavos: true,
} as const

/** Tela de configurações: dados do negócio, configuração e módulos do tenant da sessão. */
export async function obterConfiguracaoDoNegocio(tenantId: string) {
  const db = prismaDoTenant(tenantId)
  const negocio = await db.tenant.findUnique({
    where: { id: tenantId },
    select: { ...CAMPOS_DE_CONFIGURACAO, modulos: { select: { modulo: true, ativo: true } } },
  })
  if (!negocio) return null
  const modulos = Object.fromEntries(
    MODULOS_OPCIONAIS.map((m) => [m, negocio.modulos.find((x) => x.modulo === m)?.ativo ?? false]),
  ) as Record<(typeof MODULOS_OPCIONAIS)[number], boolean>
  const { modulos: _, ...dados } = negocio
  return { ...dados, modulos, onboardingConcluido: await onboardingConcluido(tenantId) }
}

/** Texto vazio vira null no banco; o resto é normalizado (telefone em E.164, cor em maiúsculas). */
function paraGravacao(dados: DadosConfiguracaoDoNegocio) {
  const textoOuNulo = (v: string) => (v === "" ? null : v)
  return {
    descricao: textoOuNulo(dados.descricao),
    email: textoOuNulo(dados.email),
    telefone: dados.telefone === "" ? null : normalizarTelefoneBR(dados.telefone),
    whatsapp: dados.whatsapp === "" ? null : normalizarTelefoneBR(dados.whatsapp),
    corPrimaria: normalizarHex(dados.corPrimaria) ?? dados.corPrimaria,
    chavePix: textoOuNulo(dados.chavePix),
    horarioCorte: textoOuNulo(dados.horarioCorte),
    antecedenciaMinimaHoras: dados.antecedenciaMinimaHoras,
    aceitaRetirada: dados.aceitaRetirada,
    aceitaEntrega: dados.aceitaEntrega,
    taxaEntregaPadraoCentavos: dados.taxaEntregaPadraoCentavos,
    pedidoMinimoCentavos: dados.pedidoMinimoCentavos,
  }
}

/**
 * Grava a configuração e registra no AuditLog só o que mudou. A chave Pix é registrada como
 * "[alterada]" (é dado sensível e o log não precisa do valor).
 */
export async function atualizarConfiguracaoDoNegocio(tenantId: string, userId: string, dados: DadosConfiguracaoDoNegocio) {
  const db = prismaDoTenant(tenantId)
  const novo = paraGravacao(dados)
  const antes = await db.tenant.findUnique({ where: { id: tenantId }, select: Object.fromEntries(Object.keys(novo).map((k) => [k, true])) })
  if (!antes) throw new Error("Tenant da sessão não encontrado.")

  await db.tenant.update({ where: { id: tenantId }, data: novo })

  const alterados = Object.keys(novo).filter((k) => (antes as Record<string, unknown>)[k] !== (novo as Record<string, unknown>)[k])
  if (alterados.length > 0) {
    const mascarar = (campo: string, valor: unknown) => (campo === "chavePix" ? "[alterada]" : valor ?? null)
    await registrarAuditoria({
      tenantId,
      userId,
      entidade: "Tenant",
      entidadeId: tenantId,
      acao: "ATUALIZAR",
      antes: Object.fromEntries(alterados.map((c) => [c, mascarar(c, (antes as Record<string, unknown>)[c])])),
      depois: Object.fromEntries(alterados.map((c) => [c, mascarar(c, (novo as Record<string, unknown>)[c])])),
    })
  }
}

/** Liga ou desliga os módulos opcionais (RF-004). O CORE não é tocado. */
export async function atualizarModulosDoNegocio(tenantId: string, userId: string, modulos: DadosModulos) {
  const db = prismaDoTenant(tenantId)
  const atuais = await db.tenantModulo.findMany({ select: { modulo: true, ativo: true } })
  const mudancas: Record<string, { antes: boolean; depois: boolean }> = {}

  for (const modulo of MODULOS_OPCIONAIS) {
    const antes = atuais.find((m) => m.modulo === modulo)?.ativo ?? false
    const depois = modulos[modulo]
    if (antes !== depois || !atuais.some((m) => m.modulo === modulo)) {
      await db.tenantModulo.upsert({
        where: { tenantId_modulo: { tenantId, modulo } },
        create: { tenantId, modulo, ativo: depois },
        update: { ativo: depois },
      })
    }
    if (antes !== depois) mudancas[modulo] = { antes, depois }
  }

  if (Object.keys(mudancas).length > 0) {
    await registrarAuditoria({
      tenantId,
      userId,
      entidade: "TenantModulo",
      entidadeId: tenantId,
      acao: "ATUALIZAR",
      antes: Object.fromEntries(Object.entries(mudancas).map(([m, v]) => [m, v.antes])),
      depois: Object.fromEntries(Object.entries(mudancas).map(([m, v]) => [m, v.depois])),
    })
  }
}
