import { normalizarHex } from "@/lib/domain/cor"
import { MODULOS_OPCIONAIS } from "@/lib/domain/modulos"
import { normalizarChavePix } from "@/lib/domain/pix"
import { normalizarTelefoneBR } from "@/lib/domain/telefone"
import type { DadosConfiguracaoDoNegocio, DadosModulos } from "@/lib/schemas/negocio"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { onboardingConcluido } from "@/lib/services/onboarding"
import { termosDaMarca } from "@/lib/domain/termos-de-marca"
import { removerLogo } from "@/lib/storage/logos"
import * as Sentry from "@sentry/nextjs"

const CAMPOS_DE_CONFIGURACAO = {
  nome: true,
  documento: true,
  slug: true,
  tipoOperacao: true,
  status: true,
  trialAteEm: true,
  descricao: true,
  email: true,
  telefone: true,
  whatsapp: true,
  corPrimaria: true,
  logoUrl: true,
  logoChave: true,
  mostrarPagamentoNaEtiqueta: true,
  termosPersonalizados: true,
  politicasComerciais: true,
  chavePix: true,
  sinalPadraoPercentual: true,
  pixNomeRecebedor: true,
  pixCidadeRecebedor: true,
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
  const { modulos: _, termosPersonalizados, ...dados } = negocio
  return {
    ...dados,
    termos: termosDaMarca(negocio.tipoOperacao, termosPersonalizados),
    modulos,
    onboardingConcluido: await onboardingConcluido(tenantId),
  }
}

/** Texto vazio vira null no banco; o resto é normalizado (telefone em E.164, cor em maiúsculas). */
function paraGravacao(dados: DadosConfiguracaoDoNegocio) {
  const textoOuNulo = (v: string) => (v === "" ? null : v)
  return {
    ...(dados.documento === undefined ? {} : { documento: dados.documento === "" ? null : normalizarChavePix(dados.documento)?.valor ?? null }),
    descricao: textoOuNulo(dados.descricao),
    email: textoOuNulo(dados.email),
    telefone: dados.telefone === "" ? null : normalizarTelefoneBR(dados.telefone),
    whatsapp: dados.whatsapp === "" ? null : normalizarTelefoneBR(dados.whatsapp),
    corPrimaria: normalizarHex(dados.corPrimaria) ?? dados.corPrimaria,
    ...(dados.mostrarPagamentoNaEtiqueta === undefined ? {} : { mostrarPagamentoNaEtiqueta: dados.mostrarPagamentoNaEtiqueta }),
    termosPersonalizados: dados.termos,
    politicasComerciais: textoOuNulo(dados.politicasComerciais),
    // Grava a chave já normalizada (CPF/CNPJ sem máscara, telefone em E.164, e-mail em minúsculas); texto fora do
    // padrão (dado legado) fica como veio e só deixa de gerar QR.
    chavePix: dados.chavePix === "" ? null : (normalizarChavePix(dados.chavePix)?.valor ?? dados.chavePix),
    ...(dados.sinalPadraoPercentual === undefined ? {} : { sinalPadraoPercentual: Number(dados.sinalPadraoPercentual) }),
    pixNomeRecebedor: textoOuNulo(dados.pixNomeRecebedor),
    pixCidadeRecebedor: textoOuNulo(dados.pixCidadeRecebedor),
    horarioCorte: textoOuNulo(dados.horarioCorte),
    antecedenciaMinimaHoras: dados.antecedenciaMinimaHoras,
    aceitaRetirada: dados.aceitaRetirada,
    aceitaEntrega: dados.aceitaEntrega,
    taxaEntregaPadraoCentavos: dados.taxaEntregaPadraoCentavos,
    pedidoMinimoCentavos: dados.pedidoMinimoCentavos,
  }
}

function valoresIguais(antes: unknown, depois: unknown): boolean {
  if (antes === depois) return true
  if (!antes || !depois || typeof antes !== "object" || typeof depois !== "object") return false
  const chavesAntes = Object.keys(antes).sort()
  const chavesDepois = Object.keys(depois).sort()
  return chavesAntes.length === chavesDepois.length
    && chavesAntes.every((chave, indice) => chave === chavesDepois[indice]
      && valoresIguais((antes as Record<string, unknown>)[chave], (depois as Record<string, unknown>)[chave]))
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

  const alterados = Object.keys(novo).filter((k) => !valoresIguais((antes as Record<string, unknown>)[k], (novo as Record<string, unknown>)[k]))
  if (alterados.length > 0) {
    const mascarar = (campo: string, valor: unknown) => ((campo === "chavePix" || campo === "documento") ? "[alterada]" : valor ?? null)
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

/** Troca ou remove a referência do logo do tenant e mantém a auditoria sem expor a chave interna. */
export async function atualizarLogoDoNegocio(
  tenantId: string,
  userId: string,
  logo: { chave: string; url: string } | null,
): Promise<void> {
  const db = prismaDoTenant(tenantId)
  const anterior = await db.tenant.findUnique({ where: { id: tenantId }, select: { logoChave: true, logoUrl: true } })
  if (!anterior) throw new Error("Tenant da sessão não encontrado.")
  await db.$transaction(async (tx) => {
    await tx.tenant.update({ where: { id: tenantId }, data: { logoChave: logo?.chave ?? null, logoUrl: logo?.url ?? null } })
    await tx.auditLog.create({
      data: {
        tenantId,
        userId,
        entidade: "Tenant",
        entidadeId: tenantId,
        acao: "ATUALIZAR",
        antes: { logo: anterior.logoUrl ? "[configurado]" : null },
        depois: { logo: logo ? "[configurado]" : null },
      },
    })
  })
  if (anterior.logoChave && anterior.logoChave !== logo?.chave) {
    void removerLogo(tenantId, anterior.logoChave).catch(Sentry.captureException)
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
