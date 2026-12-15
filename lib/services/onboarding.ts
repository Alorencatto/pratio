import { CATEGORIAS_PADRAO } from "@/lib/config/categorias-padrao"
import { TIPOS_DE_OPERACAO } from "@/lib/config/tipos-operacao"
import { MODELOS_MENSAGEM_PADRAO, EVENTOS_NOTIFICACAO } from "@/lib/config/modelos-mensagem"
import { MODULOS_OPCIONAIS, estadoDosModulos } from "@/lib/domain/modulos"
import { slugEhValido, SLUGS_RESERVADOS } from "@/lib/domain/slug"
import type { DadosOnboarding } from "@/lib/schemas/negocio"
import { ErroDeNegocio, conflito } from "@/lib/http/erros"
import { slugEstaEmUso } from "@/lib/services/plataforma/slug"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { registrarAuditoria } from "@/lib/services/auditoria"
import type { TipoOperacao } from "@/lib/generated/prisma/enums"
import { Prisma } from "@/lib/generated/prisma/client"

const ACAO_ONBOARDING = "ONBOARDING_CONCLUIDO"

function enderecoPreenchido(endereco: unknown): boolean {
  if (!endereco || typeof endereco !== "object") return false
  return Object.values(endereco as Record<string, unknown>).some((valor) => typeof valor === "string" && valor.trim().length > 0)
}

/** Verdadeiro com o marco no AuditLog, ou quando nome e endereço físico já estão preenchidos (seeds). */
export async function onboardingConcluido(tenantId: string): Promise<boolean> {
  const db = prismaDoTenant(tenantId)
  const [marca, tenant] = await Promise.all([
    db.auditLog.findFirst({
      where: { entidade: "Tenant", entidadeId: tenantId, acao: ACAO_ONBOARDING },
      select: { id: true },
    }),
    db.tenant.findUnique({ where: { id: tenantId }, select: { nome: true, endereco: true } }),
  ])
  if (marca !== null) return true
  return Boolean(tenant?.nome?.trim() && enderecoPreenchido(tenant.endereco))
}

/** Progresso real do checklist de ativação (RF-003 / #197), sempre isolado pelo tenant da sessão. */
export async function progressoDeAtivacao(tenantId: string) {
  const db = prismaDoTenant(tenantId)
  const [insumos, receitas, produtos, estoque] = await Promise.all([
    db.insumo.count({ where: { ativo: true } }),
    db.receita.count(),
    db.produto.count(),
    db.tenantModulo.findFirst({ where: { modulo: "ESTOQUE", ativo: true }, select: { id: true } }),
  ])
  return {
    insumo: insumos > 0,
    receita: receitas > 0,
    produto: produtos > 0,
    /** Passo opcional: conta como feito quando o módulo Estoque está ligado. */
    estoque: estoque !== null,
  }
}

export type ProgressoDeAtivacao = Awaited<ReturnType<typeof progressoDeAtivacao>>

/** Textos curtos do que ainda falta no checklist (banner de Hoje/Configurações). */
export function faltasDoProgresso(progresso: ProgressoDeAtivacao): string[] {
  const rotulos: { chave: keyof ProgressoDeAtivacao; rotulo: string }[] = [
    { chave: "insumo", rotulo: "cadastrar o primeiro insumo" },
    { chave: "receita", rotulo: "criar a primeira receita" },
    { chave: "produto", rotulo: "criar o primeiro produto" },
    { chave: "estoque", rotulo: "contar o estoque inicial" },
  ]
  return rotulos.filter((item) => !progresso[item.chave]).map((item) => item.rotulo)
}

/**
 * Padrões do tipo de operação, copiados para o tenant (seções 4 e 9.5): módulos, categorias e modelos
 * de mensagem. `skipDuplicates` preserva o que o produtor já editou.
 */
export async function aplicarPadroesDoTenant(tenantId: string, tipo: TipoOperacao): Promise<void> {
  const db = prismaDoTenant(tenantId)
  const estado = estadoDosModulos(tipo)

  for (const modulo of MODULOS_OPCIONAIS) {
    await db.tenantModulo.upsert({
      where: { tenantId_modulo: { tenantId, modulo } },
      create: { tenantId, modulo, ativo: estado[modulo] },
      update: { ativo: estado[modulo] },
    })
  }

  await db.categoria.createMany({
    data: CATEGORIAS_PADRAO[tipo].map((c) => ({ tenantId, tipo: c.tipo, nome: c.nome, ordem: c.ordem })),
    skipDuplicates: true,
  })

  await db.modeloMensagem.createMany({
    data: EVENTOS_NOTIFICACAO.map((evento) => ({
      tenantId,
      evento,
      canal: "WHATSAPP" as const,
      texto: MODELOS_MENSAGEM_PADRAO[evento],
    })),
    skipDuplicates: true,
  })
}

/** Conclui o onboarding (RF-003): nome, endereço, tipo e padrões. Só uma vez. */
export async function concluirOnboarding(tenantId: string, userId: string, dados: DadosOnboarding): Promise<void> {
  if (await onboardingConcluido(tenantId)) {
    throw new ErroDeNegocio(409, "ONBOARDING_CONCLUIDO", "A configuração inicial já foi concluída. Ajuste o negócio em Configurações.")
  }
  if (!slugEhValido(dados.slug) || SLUGS_RESERVADOS.has(dados.slug)) {
    throw new ErroDeNegocio(422, "SLUG_INVALIDO", "Esse endereço não pode ser usado.")
  }
  if (await slugEstaEmUso(dados.slug, tenantId)) {
    throw conflito("SLUG_EM_USO", "Esse endereço já está em uso. Escolha outro.")
  }

  try {
    await prismaDoTenant(tenantId).tenant.update({
      where: { id: tenantId },
      data: { nome: dados.nomeNegocio, slug: dados.slug, tipoOperacao: dados.tipoOperacao },
    })
  } catch (erro) {
    // Corrida entre a checagem e a gravação: o índice único do banco tem a palavra final.
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
      throw conflito("SLUG_EM_USO", "Esse endereço já está em uso. Escolha outro.")
    }
    throw erro
  }

  await aplicarPadroesDoTenant(tenantId, dados.tipoOperacao)
  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "Tenant",
    entidadeId: tenantId,
    acao: ACAO_ONBOARDING,
    depois: { eventoProduto: "onboarding_passo", canal: "PAINEL", passo: "CONCLUSAO", nome: dados.nomeNegocio, slug: dados.slug, tipoOperacao: dados.tipoOperacao, tipoDoNegocio: TIPOS_DE_OPERACAO[dados.tipoOperacao].rotulo },
  })
}
